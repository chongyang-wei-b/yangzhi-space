-- Run in the CloudBase PostgreSQL SQL editor (public schema).
-- Additive only. The existing pgdoc_data collections are NOT modified.
BEGIN;

CREATE TABLE IF NOT EXISTS public.users (
  id text PRIMARY KEY CHECK (id ~ '^[a-f0-9]{32}$'),
  nickname text NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 20),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.orders (
  id text PRIMARY KEY CHECK (id ~ '^[a-f0-9]{32}$'),
  user_id text NOT NULL REFERENCES public.users(id),
  client_order_id text NOT NULL CHECK (client_order_id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  payload_hash text NOT NULL CHECK (payload_hash ~ '^[a-f0-9]{32}$'),
  nickname text NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 20),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, client_order_id)
);
CREATE INDEX IF NOT EXISTS orders_user_id_id_idx ON public.orders (user_id, id);
CREATE TABLE IF NOT EXISTS public.order_items (
  order_id text NOT NULL REFERENCES public.orders(id),
  line_no integer NOT NULL CHECK (line_no BETWEEN 1 AND 100),
  dish_id text NOT NULL CHECK (dish_id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  dish_name text NOT NULL CHECK (char_length(dish_name) BETWEEN 1 AND 80),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  PRIMARY KEY (order_id, line_no),
  UNIQUE (order_id, dish_id)
);
CREATE TABLE IF NOT EXISTS public.order_ingredients (
  order_id text NOT NULL,
  line_no integer NOT NULL,
  ingredient_no integer NOT NULL CHECK (ingredient_no BETWEEN 1 AND 50),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  quantity numeric NOT NULL CHECK (quantity > 0 AND quantity <= 1000000),
  unit text NOT NULL CHECK (char_length(unit) BETWEEN 1 AND 20),
  PRIMARY KEY (order_id, line_no, ingredient_no),
  FOREIGN KEY (order_id, line_no) REFERENCES public.order_items(order_id, line_no)
);

-- Defense in depth: clients may not read or modify these tables directly.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_ingredients ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.users, public.orders, public.order_items, public.order_ingredients FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.users TO service_role;
GRANT SELECT, INSERT ON TABLE public.orders, public.order_items, public.order_ingredients TO service_role;

-- One RPC call per operation. SECURITY INVOKER deliberately does not elevate
-- database permissions. The service-role check also fails closed if an end
-- user directly calls the RPC (CloudBase currently does not enforce EXECUTE
-- grants at the gateway for all RPCs).
CREATE OR REPLACE FUNCTION public.yangzhi_gateway(
  p_action text, p_owner text, p_nickname text DEFAULT NULL,
  p_order_id text DEFAULT NULL, p_client_id text DEFAULT NULL,
  p_hash text DEFAULT NULL, p_items jsonb DEFAULT NULL,
  p_cursor text DEFAULT ''
) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp
AS $$
DECLARE
  v_nickname text;
  v_existing public.orders%ROWTYPE;
  v_inserted text;
  v_orders jsonb;
  v_count integer;
  v_next text;
BEGIN
  IF current_user <> 'service_role' THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;
  IF p_owner IS NULL OR p_owner !~ '^[a-f0-9]{32}$' THEN
    RAISE EXCEPTION 'Invalid owner';
  END IF;

  IF p_action = 'login' THEN
    -- First visit registers a pseudonymous account without requiring a name.
    -- The client may change this temporary display name at any time.
    INSERT INTO public.users(id, nickname) VALUES(p_owner, '用户' || upper(left(p_owner, 8)))
      ON CONFLICT (id) DO NOTHING;
    SELECT nickname INTO v_nickname FROM public.users WHERE id = p_owner;
    RETURN jsonb_build_object('ok', true, 'data', jsonb_build_object('nickname', coalesce(v_nickname, '')));
  ELSIF p_action = 'saveProfile' THEN
    IF p_nickname IS NULL OR char_length(btrim(p_nickname)) NOT BETWEEN 1 AND 20 THEN
      RETURN jsonb_build_object('ok', false, 'message', '请输入 1 至 20 字昵称');
    END IF;
    INSERT INTO public.users(id, nickname) VALUES(p_owner, btrim(p_nickname))
      ON CONFLICT (id) DO UPDATE SET nickname = EXCLUDED.nickname, updated_at = now();
    RETURN jsonb_build_object('ok', true, 'data', NULL);
  ELSIF p_action = 'saveOrder' THEN
    IF p_order_id IS NULL OR p_order_id !~ '^[a-f0-9]{32}$'
       OR p_hash IS NULL OR p_hash !~ '^[a-f0-9]{32}$'
       OR p_client_id IS NULL OR p_client_id !~ '^[a-zA-Z0-9_-]{1,128}$'
       OR p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
      RAISE EXCEPTION 'Invalid order';
    END IF;
    IF jsonb_array_length(p_items) NOT BETWEEN 1 AND 100 THEN
      RAISE EXCEPTION 'Invalid order items';
    END IF;
    SELECT nickname INTO v_nickname FROM public.users WHERE id = p_owner;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'message', '请先设置昵称');
    END IF;

    INSERT INTO public.orders (id, user_id, client_order_id, payload_hash, nickname)
      VALUES (p_order_id, p_owner, p_client_id, p_hash, v_nickname)
      ON CONFLICT DO NOTHING RETURNING id INTO v_inserted;
    IF v_inserted IS NULL THEN
      SELECT * INTO v_existing FROM public.orders
        WHERE user_id = p_owner AND client_order_id = p_client_id;
      IF FOUND AND v_existing.id = p_order_id AND v_existing.payload_hash = p_hash THEN
        RETURN jsonb_build_object('ok', true, 'data', NULL);
      END IF;
      RETURN jsonb_build_object('ok', false, 'message', '订单编号已使用，请重新点菜');
    END IF;

    INSERT INTO public.order_items(order_id, line_no, dish_id, dish_name, quantity)
      SELECT p_order_id, x.n::integer, x.item->>'id', x.item->>'name', (x.item->>'quantity')::integer
      FROM jsonb_array_elements(p_items) WITH ORDINALITY AS x(item,n);
    INSERT INTO public.order_ingredients(order_id, line_no, ingredient_no, name, quantity, unit)
      SELECT p_order_id, x.n::integer, y.n::integer, y.item->>'name',
             (y.item->>'quantity')::numeric, y.item->>'unit'
      FROM jsonb_array_elements(p_items) WITH ORDINALITY AS x(item,n)
      CROSS JOIN LATERAL jsonb_array_elements(coalesce(x.item->'ingredients', '[]'::jsonb))
        WITH ORDINALITY AS y(item,n);
    RETURN jsonb_build_object('ok', true, 'data', NULL);
  ELSIF p_action = 'listOrders' THEN
    IF p_cursor IS NULL OR (p_cursor <> '' AND p_cursor !~ '^[a-f0-9]{32}$') THEN
      RAISE EXCEPTION 'Invalid cursor';
    END IF;
    WITH page AS (
      SELECT * FROM public.orders
      WHERE user_id = p_owner AND id > p_cursor ORDER BY id LIMIT 50
    )
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', o.client_order_id, 'nickname', o.nickname,
      'createdAt', to_char(o.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'items', (
        SELECT coalesce(jsonb_agg(jsonb_build_object(
          'id', i.dish_id, 'name', i.dish_name, 'quantity', i.quantity,
          'ingredients', (
            SELECT coalesce(jsonb_agg(jsonb_build_object(
              'name', g.name, 'quantity', g.quantity, 'unit', g.unit
            ) ORDER BY g.ingredient_no), '[]'::jsonb)
            FROM public.order_ingredients g WHERE g.order_id = i.order_id AND g.line_no = i.line_no
          )
        ) ORDER BY i.line_no), '[]'::jsonb)
        FROM public.order_items i WHERE i.order_id = o.id
      )
    ) ORDER BY o.id), '[]'::jsonb), count(*)::integer, max(o.id)
    INTO v_orders, v_count, v_next FROM page o;
    RETURN jsonb_build_object('ok', true, 'data',
      jsonb_build_object('orders', v_orders, 'cursor', CASE WHEN v_count = 50 THEN v_next ELSE '' END));
  END IF;
  RETURN jsonb_build_object('ok', false, 'message', '操作未支持');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.yangzhi_gateway(text,text,text,text,text,text,jsonb,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.yangzhi_gateway(text,text,text,text,text,text,jsonb,text) TO service_role;
COMMIT;
