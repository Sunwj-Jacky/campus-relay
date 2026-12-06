import { DevOnly } from "@/components/DevOnly";
import PreviewClient from "./preview-client";

/**
 * 移动端预览页 —— 仅开发环境可用。
 * 生产构建下服务端直接 404。
 */
export default function MobilePreview() {
  return (
    <DevOnly>
      <PreviewClient />
    </DevOnly>
  );
}
