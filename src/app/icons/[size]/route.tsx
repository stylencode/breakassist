import { renderIcon } from "@/lib/icon";

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const n = Number(size);
  return renderIcon([192, 512].includes(n) ? n : 192);
}
