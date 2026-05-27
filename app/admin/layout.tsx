import Link from "next/link";
import { Settings } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="mx-auto flex max-w-6xl justify-end px-4 pt-4 md:px-6 md:pt-6">
        <Link href="/admin/channels" className={buttonVariants({ variant: "outline" })}>
          <Settings className="mr-2 size-4" />
          {"\u6e20\u9053\u7ba1\u7406"}
        </Link>
      </div>
      {children}
    </>
  );
}
