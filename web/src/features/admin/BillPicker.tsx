/* Take or choose a photo of the bill. The phone shrinks it to about 20 KB right away, so what is kept costs almost nothing.
 * The picture is held here until the payment is saved; `uploadBill` then attaches it. */
import { useEffect, useRef, useState } from "react";
import { PiCameraBold, PiXBold } from "react-icons/pi";
import { BILL_LIMITS } from "../../../../shared/bills.ts";
import { api, announceError, errorMessage } from "../../lib/api.ts";
import { PhotoTooLargeError, compressImage } from "../../lib/compressImage.ts";
import { Button } from "../../components/ui/Button.tsx";
import { useAdmin } from "./AdminShell.tsx";

/** A compressed bill waiting to be saved: the base64 to send, and a small preview to show. */
export interface PickedBill {
  data: string;
  previewUrl: string;
}

/** Attaches the picked bill to a saved payment. Resolves true when kept; on failure tells the user and resolves false. */
export async function uploadBill(gymId: string, paymentId: string | null | undefined, bill: PickedBill | null): Promise<boolean> {
  if (!bill || !paymentId) return true;
  try {
    await api.post(`/gyms/${gymId}/payments/${paymentId}/bill`, { data: bill.data });
    return true;
  } catch (err) {
    announceError(`Saved, but the bill was not kept. ${errorMessage(err)} You can add it from the receipt.`);
    return false;
  }
}

/** About 20 KB when the picture allows it; a busy photo that can't get that small may use up to the 30 KB the server accepts. */
async function compressBill(file: File): Promise<string> {
  try {
    return await compressImage(file, BILL_LIMITS.maxSide, BILL_LIMITS.targetBytes, BILL_LIMITS.minSide);
  } catch (err) {
    if (!(err instanceof PhotoTooLargeError)) throw err;
    return compressImage(file, BILL_LIMITS.maxSide, BILL_LIMITS.maxBytes, BILL_LIMITS.minSide);
  }
}

/** Shown only when the gym's plan includes bill photos; on other plans the payment forms simply have no bill step. */
export function BillPicker({ value, onChange, disabled }: { value: PickedBill | null; onChange: (bill: PickedBill | null) => void; disabled?: boolean }) {
  const { gym } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => (value ? URL.revokeObjectURL(value.previewUrl) : undefined), [value]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const data = await compressBill(file);
      const type = data.startsWith("UklGR") ? "image/webp" : "image/jpeg";
      const bytes = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
      onChange({ data, previewUrl: URL.createObjectURL(new Blob([bytes], { type })) });
    } catch (err) {
      announceError(errorMessage(err));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  if (!gym.plan.features.billPhotos) return null;
  return (
    <div className="bill-picker">
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void pick(e.target.files?.[0])} />
      {value ? (
        <div className="bill-picker__picked">
          <img src={value.previewUrl} alt="Bill" />
          <span className="muted" style={{ fontSize: 13, flex: 1 }}>
            {Math.max(1, Math.round((value.data.length * 3) / 4 / 1024))} KB
          </span>
          <Button size="sm" icon={<PiXBold />} onClick={() => onChange(null)} disabled={disabled}>
            Remove
          </Button>
        </div>
      ) : (
        <Button icon={<PiCameraBold />} loading={busy} disabled={disabled} onClick={() => input.current?.click()}>
          Add a photo of the bill
        </Button>
      )}
    </div>
  );
}
