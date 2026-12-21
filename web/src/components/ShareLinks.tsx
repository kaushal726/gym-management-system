import { useState } from "react";
import { PiCopyBold, PiShareNetworkBold, PiWhatsappLogoBold } from "react-icons/pi";
import { PLANS_PAGE_PATH } from "../lib/publicLinks.ts";
import { Button, ButtonLink } from "./ui/Button.tsx";
import { Sheet } from "./ui/Sheet.tsx";
import { useToast } from "./ui/Toast.tsx";
import "./ShareLinks.css";

export function ShareLinks() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon={<PiShareNetworkBold />} onClick={() => setOpen(true)}>Share links</Button>
      <Sheet open={open} title="Share links" onClose={() => setOpen(false)}>
        <div className="form-grid">
          <PublicLink title="GymDesk app" description="Sign in to GymDesk" path="/" />
          <PublicLink title="Promotion page" description="Explore features, plans and pricing" path={PLANS_PAGE_PATH} />
        </div>
      </Sheet>
    </>
  );
}

function PublicLink({ title, description, path }: { title: string; description: string; path: string }) {
  const toast = useToast();
  const url = new URL(path, window.location.origin).href;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch {
      toast("Select the link and copy it manually.", "error");
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title, url });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      toast("Could not share. Try copying instead.", "error");
    }
  };

  return (
    <section className="card card--pad form-grid" aria-label={title}>
      <div>
        <h3>{title}</h3>
        <p className="muted">{description}</p>
      </div>
      <a href={url} target="_blank" rel="noopener noreferrer" className="share-links__url">
        {url}
      </a>
      <div className="share-links__actions">
        <Button variant="primary" icon={<PiCopyBold />} onClick={copy}>Copy</Button>
        <ButtonLink external href={`https://wa.me/?text=${encodeURIComponent(url)}`} icon={<PiWhatsappLogoBold />}>WhatsApp</ButtonLink>
        {typeof navigator.share === "function" && (
          <Button icon={<PiShareNetworkBold />} onClick={share}>Share</Button>
        )}
      </div>
    </section>
  );
}
