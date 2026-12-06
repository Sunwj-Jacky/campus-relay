"use client";

import { Modal } from "@/components/Modal";

/* ============================================================
   联系方式弹窗 —— 页脚「联系方式」与规则页反馈入口共用
   ============================================================ */

export function ContactModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="CAMPUS RELAY / CONTACT"
      en="Contact"
      title="联系我们"
      width="max-w-[520px]"
    >
      <p>无论是使用问题、功能建议，还是订单争议，我们都希望听到你的反馈。</p>

      <div className="mt-7 border border-line bg-paper-2/50 p-5">
        <div className="font-mono-ui text-[9.5px] uppercase tracking-[0.2em] text-ink-3">
          项目负责人
        </div>
        <div className="mt-2 font-display text-[17px]">Weijie Sun（孙炜杰）</div>
        <div className="mt-1 font-sans text-[12.5px] text-ink-3">
          中国人民大学 · 数据库系统概论课程项目
        </div>
      </div>

      <div className="mt-5 border border-line bg-paper-2/50 p-5">
        <div className="font-mono-ui text-[9.5px] uppercase tracking-[0.2em] text-ink-3">
          项目邮箱
        </div>
        <a
          href="mailto:sunweijie2024201578@ruc.edu.cn"
          className="mt-2 block break-all font-mono-ui text-[14px] text-brick underline-sweep"
        >
          sunweijie2024201578@ruc.edu.cn
        </a>
        <p className="mt-4 font-sans text-[12.5px] leading-[1.95] text-ink-3">
          来信请注明学号或管理员账号、涉及的委托编号或流水编号（如 CR-002481），以便定位记录。一般情况下会在两个工作日内回复。
        </p>
      </div>

      <div className="mt-5 border border-line bg-paper-2/50 p-5">
        <div className="font-mono-ui text-[9.5px] uppercase tracking-[0.2em] text-ink-3">
          问题反馈
        </div>
        <p className="mt-2 font-sans text-[12.5px] leading-[1.95] text-ink-2">
          功能建议、使用问题与订单争议，均可通过上述邮箱提交。若涉及已结算交易，请在邮件中附上流水编号，便于在申诉记录中核对。
        </p>
      </div>
    </Modal>
  );
}
