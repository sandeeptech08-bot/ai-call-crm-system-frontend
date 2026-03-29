"use client";

import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

interface LogoutConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export function LogoutConfirmModal({ open, onClose, onConfirm, isLoading }: LogoutConfirmModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Sign out">
      <div className="space-y-5">
        <p className="text-sm text-slate-600">
          Are you sure you want to sign out? You&apos;ll need to log in again to access your account.
        </p>

        <div className="flex gap-3 justify-end">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-red-600 hover:bg-red-700 focus:ring-red-500 text-white"
          >
            {isLoading ? "Signing out…" : "Yes, sign out"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
