"use client";

import { AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export function ConfirmationDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: ConfirmationDialogProps) {
  const confirm = () => {
    onConfirm();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      className="sm:max-w-md"
      zIndex={10000}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmation-dialog-title"
        aria-describedby="confirmation-dialog-description"
      >
        <DialogHeader>
          <DialogTitle
            id="confirmation-dialog-title"
            className="flex items-center gap-2"
          >
            <AlertTriangle size={20} className="text-amber-500" />
            {title}
          </DialogTitle>
          <DialogDescription id="confirmation-dialog-description">
            {description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col-reverse sm:flex-row">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={confirm}
            className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 sm:w-auto"
          >
            {confirmLabel}
          </button>
        </DialogFooter>
      </div>
    </Dialog>
  );
}
