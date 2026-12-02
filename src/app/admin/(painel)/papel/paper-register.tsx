"use client";

import { useActionState, useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { registerPaper } from "@/app/actions/admin";
import { compressImage, uploadFile } from "@/lib/client-upload";
import { Button } from "@/components/ui";

export function PaperRegister({ studentId, studentName, day }: { studentId: string; studentName: string; day: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(registerPaper, null);
  const [att, setAtt] = useState<{ id?: string; preview?: string; busy?: boolean; error?: string }>({});
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(f: File | undefined) {
    if (!f) return;
    const small = await compressImage(f, 2000);
    setAtt({ preview: URL.createObjectURL(small), busy: true });
    try {
      const r = await uploadFile(small, "paper");
      setAtt((a) => ({ ...a, id: r.id, busy: false }));
    } catch (e) {
      setAtt((a) => ({ ...a, busy: false, error: (e as Error).message }));
    }
  }

  if (state?.ok) return <p className="mt-2 font-bold text-menta-esc">{state.ok}</p>;

  if (!open) {
    return (
      <Button variant="sol" size="sm" className="mt-2" onClick={() => setOpen(true)}>
        📝 Entregou no papel
      </Button>
    );
  }

  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="studentId" value={studentId} />
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="attachmentId" value={att.id ?? ""} />
      <div className="flex items-center gap-2">
        <Button type="button" variant="branco" size="sm" onClick={() => fileRef.current?.click()} disabled={att.busy}>
          {att.busy ? <Loader2 aria-hidden="true" className="animate-spin" size={16} /> : <Camera aria-hidden="true" size={16} />} Foto da cartinha
        </Button>
        {att.preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={att.preview} alt="" className="h-12 w-12 rounded-lg object-cover" />
        )}
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
      {att.error && <p className="text-[13px] font-bold text-coral-esc">{att.error}</p>}
      <label htmlFor={`note-${studentId}`} className="sr-only">
        Transcrição da cartinha de {studentName} (opcional)
      </label>
      <textarea
        id={`note-${studentId}`}
        name="note"
        rows={2}
        placeholder="Transcrição (opcional)"
        className="block w-full rounded-xl border-2 border-borda px-3 py-2 text-[14px] focus:border-tangerina focus:outline-none"
      />
      {state?.error && (
        <p role="alert" className="text-[13px] font-bold text-coral-esc">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="tangerina" size="sm" disabled={pending || att.busy}>
          Registrar
        </Button>
        <Button type="button" variant="fantasma" size="sm" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
