import { Logo } from "./Logo";

export function LogoTile({ id, name }: { id: string; name: string }) {
  return (
    <span className="mx-auto grid size-15 place-items-center rounded-2xl border border-line bg-bg shadow-[0_2px_8px_-2px_rgb(0_0_0/0.1)]">
      <Logo id={id} name={name} size="stage" />
    </span>
  );
}
