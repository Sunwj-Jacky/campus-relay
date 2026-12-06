import { DevOnly } from "@/components/DevOnly";
import AuditClient from "./audit-client";

/**
 * 移动端布局体检 —— 仅开发环境可用。
 * 生产构建下服务端直接 404。
 */
export default function MobileAudit() {
  return (
    <DevOnly>
      <AuditClient />
    </DevOnly>
  );
}
