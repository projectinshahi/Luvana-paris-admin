"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";

// One image upload slot: a preview shaped like the slot on the site (so nothing is
// hidden by cropping), the recommended size, and a warning — never a block — when
// the image is more than 2% off the recommended shape.
export default function ImageSlot({
  label,
  name,
  src,
  ratio,
  hint,
  uploading,
  onFile,
  onRemove,
}: {
  label: string;
  name: string;
  src?: string;
  ratio: number; // recommended width ÷ height
  hint: string;
  uploading: boolean;
  onFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) {
  const [size, setSize] = useState<{ src: string; w: number; h: number }>();
  const off = src && size?.src === src && Math.abs(size.w / size.h / ratio - 1) > 0.02 ? size : undefined;

  return (
    <div>
      <label className="block text-sm text-muted-foreground mb-1">{label}</label>
      {src && (
        <div className="mb-2">
          <img
            src={src}
            alt="preview"
            onLoad={(e) => setSize({ src, w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            style={{ aspectRatio: ratio }}
            className={`${ratio < 1 ? "h-44" : "h-28"} w-auto max-w-full object-contain rounded border bg-muted`}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-1 text-red-600 hover:text-red-700"
            onClick={onRemove}
          >
            Remove
          </Button>
        </div>
      )}
      <input type="file" name={name} accept="image/*" onChange={onFile} className="w-full" disabled={uploading} />
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      {off && (
        <p className="mt-1 text-xs text-amber-700">
          This image is {off.w} × {off.h} px, a different shape from the recommended size, so the site will crop
          or letterbox it. You can still save.
        </p>
      )}
    </div>
  );
}
