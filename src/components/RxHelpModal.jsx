import React from "react";
import { SealCheck, Truck, FileText, ShieldCheck } from "@phosphor-icons/react";
import Modal from "./ui/Modal";
import Button from "./ui/Button";

/**
 * Concise patient guide explaining Rx vs OTC, valid prescription checklist, and delivery ETAs.
 */
export default function RxHelpModal({ open, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Prescription & Delivery Guide"
      subtitle="Quick answers on Rx verification, valid prescription criteria, and dispatch times."
      maxWidth="max-w-lg"
    >
      <div className="space-y-4 text-sm text-slate-700">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
          <div className="flex items-center gap-2 font-heading font-bold text-slate-900">
            <FileText size={18} weight="duotone" className="text-red-600 shrink-0" aria-hidden="true" />
            Rx vs. OTC Medicines
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            <strong>OTC (Over the Counter)</strong> items can be ordered directly without a prescription.{" "}
            <strong>Rx (Prescription Required)</strong> medications require a valid doctor&apos;s prescription photo or PDF before dispatch.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
          <div className="flex items-center gap-2 font-heading font-bold text-slate-900">
            <SealCheck size={18} weight="duotone" className="text-sky-700 shrink-0" aria-hidden="true" />
            Valid Prescription Checklist
          </div>
          <ul className="list-disc pl-5 text-xs space-y-1 text-slate-600">
            <li>Doctor&apos;s full name, registration number, and signature/stamp are visible.</li>
            <li>Patient name, issue date, medicine name, and dosage strength are legible.</li>
            <li>Accepted formats: JPG, PNG, WEBP, or PDF. If rejected, you can re-upload directly from <strong>My Orders</strong>.</li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
          <div className="flex items-center gap-2 font-heading font-bold text-slate-900">
            <Truck size={18} weight="duotone" className="text-green-700 shrink-0" aria-hidden="true" />
            Delivery Speed &amp; PIN Check
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Metro zones ship within <strong>2–4 hours</strong>; standard zones arrive in <strong>1–4 business days</strong>. Orders of <strong>₹499+</strong> qualify for free express delivery (₹49 below ₹499).
          </p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={15} weight="fill" className="text-green-700" aria-hidden="true" />
            Pharmacist desk: support@medistore.in
          </span>
          <Button variant="primary" size="sm" onClick={onClose}>
            Got it
          </Button>
        </div>
      </div>
    </Modal>
  );
}

