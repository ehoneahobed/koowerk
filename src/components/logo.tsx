"use client"

import Image from "next/image"
import Link from "next/link"

import { cn } from "@/lib/utils"

type Props = React.ComponentProps<"div">

export function Logo({ className, ...props }: Props) {
  return (
    <Link href="/">
      <div
        className={cn(
          "mb-2 flex h-10 w-32 items-center justify-center object-contain sm:w-40 md:w-48 lg:w-56",
          className
        )}
        {...props}
      >
        <Image
          src="/logo.png"
          alt="Logo"
          className="h-auto w-auto object-contain"
          height={200}
          width={400}
          priority
          unoptimized
        />
      </div>
    </Link>
  )
}
