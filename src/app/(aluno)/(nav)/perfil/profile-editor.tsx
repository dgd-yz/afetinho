"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { saveProfile } from "@/app/actions/student";
import { AVATARS, AVATAR_COLORS } from "@/lib/content";
import { Avatar, Button, Card, FieldError } from "@/components/ui";
import { Sheet } from "@/components/sheet";

export function ProfileEditor(props: { avatar: string; color: string; nickname: string; fullName: string }) {
  const [open, setOpen] = useState(false);
  const [avatar, setAvatar] = useState(props.avatar);
  const [color, setColor] = useState(props.color);
  const [nickname, setNickname] = useState(props.nickname);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save() {
    setError(null);
    start(async () => {
      const r = await saveProfile({ avatar, color, nickname });
      if (r.error) setError(r.error);
      else setOpen(false);
    });
  }

  return (
    <Card className="flex items-center gap-4">
      <Avatar emoji={props.avatar} color={props.color} size={72} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-[22px] font-bold leading-tight">{props.nickname}</p>
        <p className="truncate text-[14px] text-ameixa-2">{props.fullName}</p>
      </div>
      <Button variant="branco" size="sm" onClick={() => setOpen(true)} aria-label="Editar perfil">
        <Pencil aria-hidden="true" size={18} />
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Editar perfil">
        <div className="flex justify-center">
          <Avatar emoji={avatar} color={color} size={88} />
        </div>
        <div className="mt-4 grid grid-cols-6 gap-2" role="group" aria-label="Avatar">
          {AVATARS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAvatar(a)}
              aria-pressed={avatar === a}
              aria-label={`Avatar ${a}`}
              className={`aspect-square rounded-2xl border-2 text-[26px] ${avatar === a ? "border-tangerina bg-sol-claro" : "border-borda bg-white"}`}
            >
              {a}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Cor de fundo">
          {AVATAR_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-pressed={color === c}
              aria-label={`Cor ${c}`}
              className={`h-11 w-11 rounded-full border-4 ${color === c ? "border-ameixa" : "border-white"}`}
              style={{ background: c }}
            />
          ))}
        </div>
        <label htmlFor="apelido-edit" className="mt-4 block font-display text-[17px] font-bold">
          Apelido
        </label>
        <input
          id="apelido-edit"
          value={nickname}
          maxLength={24}
          onChange={(e) => setNickname(e.target.value)}
          className="mt-1.5 block w-full rounded-2xl border-2 border-borda bg-white px-4 py-3 text-[17px] font-bold focus:border-tangerina focus:outline-none"
        />
        <FieldError>{error}</FieldError>
        <Button variant="tangerina" size="lg" className="mt-4 w-full" onClick={save} disabled={pending}>
          Salvar
        </Button>
      </Sheet>
    </Card>
  );
}
