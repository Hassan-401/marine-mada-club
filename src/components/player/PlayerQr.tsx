"use client";

import { Button } from "@/components/ui/Button";
import { useDict } from "@/i18n/client";

/**
 * A player's QR code (SVG generated on the server from /p/<id>) with download
 * and print. Scanning opens the player's profile for whoever is allowed to see it.
 */
export function PlayerQr({ svg, name, meta, fileName }: { svg: string; name: string; meta: string; fileName: string }) {
  const t = useDict();
  const Q = t.dash.qr;

  /** PNG card: QR + name, sized for WhatsApp or printing. */
  const download = async () => {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await img.decode();
    const W = 900;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = W + 170;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 40, 40, W - 80, W - 80);
    g.fillStyle = "#111";
    g.textAlign = "center";
    g.direction = document.documentElement.dir === "rtl" ? "rtl" : "ltr";
    g.font = "bold 54px Alexandria, Archivo, sans-serif";
    g.fillText(name, W / 2, W + 40);
    g.fillStyle = "#666";
    g.font = "36px Alexandria, Archivo, sans-serif";
    g.fillText(meta, W / 2, W + 100);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `${fileName}-qr.png`;
    a.click();
  };

  const print = () => {
    const w = window.open("", "_blank", "width=480,height=640");
    if (!w) return;
    const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
    w.document.write(
      `<!doctype html><html dir="${document.documentElement.dir}"><head><meta charset="utf-8"><title>${esc(name)}</title>
      <style>body{margin:0;display:grid;place-items:center;min-height:100vh;font-family:Alexandria,Archivo,system-ui,sans-serif}
      .c{width:7cm;text-align:center}.c svg{width:100%;height:auto}h1{font-size:16pt;margin:.3cm 0 0}p{margin:.1cm 0 0;color:#555;font-size:11pt}</style></head>
      <body><div class="c">${svg}<h1>${esc(name)}</h1><p>${esc(meta)}</p></div><script>onload=()=>{print();setTimeout(()=>close(),300)}<\/script></body></html>`,
    );
    w.document.close();
  };

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <div className="w-40 shrink-0 bg-white p-2" role="img" aria-label={Q.alt.replace("{name}", name)} dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="flex flex-col gap-3 text-center sm:text-start">
        <p className="text-sm text-fg-dim">{Q.desc}</p>
        <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
          <Button size="sm" variant="outline" icon={null} iconLeft="download" onClick={download}>
            {Q.download}
          </Button>
          <Button size="sm" variant="ghost" icon={null} iconLeft="print" onClick={print}>
            {Q.print}
          </Button>
        </div>
      </div>
    </div>
  );
}
