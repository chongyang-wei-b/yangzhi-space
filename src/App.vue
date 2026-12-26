<script lang="ts">
import { isCloudConfigured, signIn } from './services/cloud';
export default {
  onLaunch() {
    // Register the authenticated WeChat account on first entry. A failure is
    // retried and displayed by the profile/menu pages, without local fallback.
    if (isCloudConfigured()) void signIn().catch(() => undefined);
  }
};
</script>

<style lang="scss">
page {
  background-color: #ffffff;
  color: #333333;
  font-size: 28rpx;
  line-height: 1.5;
}
</style>
