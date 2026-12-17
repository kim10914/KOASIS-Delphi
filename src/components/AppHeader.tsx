import Image from "next/image";
import { appHeaderText } from "@/constants/ui";

export default function AppHeader() {
  return (
    <header className="flex h-14 items-center">
      <div className="flex items-center gap-2">
        <Image
          src={appHeaderText.logoSrc}
          alt={appHeaderText.logoAlt}
          width={28}
          height={19}
          preload
        />
        <span className="font-brand text-xl font-semibold tracking-tight text-text-strong">
          {appHeaderText.wordmark}
        </span>
      </div>
    </header>
  );
}
