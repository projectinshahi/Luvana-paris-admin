"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import ImageSlot from "@/components/ImageSlot";
import { ScrollArea } from "@/components/ui/scroll-area";
import toast from "react-hot-toast";
import { api } from "@/utils/api";

type BannerPayload = {
  _id?: string;
  name?: string;
  titleEnglish: string;
  titleArabic?: string;
  descriptionEnglish?: string;
  descriptionArabic?: string;
  imageUrlEnglish?: string;
  imageMobileUrlEnglish?: string,
  imageUrlArabic?: string;
  imageMobileUrlArabic?: string;
  publicIdEnglish?: string;
  publicIdMobileEnglish?: string;
  publicIdArabic?: string;
  publicIdMobileArabic?: string;
  linkUrl?: string;
  sortOrder?: number;
  status?: "active" | "inactive";
};

// One source of truth for which publicId field belongs to which image slot.
// Upload and remove both read it, so they cannot drift apart and orphan — or
// delete — the wrong Cloudinary asset.
const PUBLIC_ID_KEY = {
  imageUrlEnglish: "publicIdEnglish",
  imageMobileUrlEnglish: "publicIdMobileEnglish",
  imageUrlArabic: "publicIdArabic",
  imageMobileUrlArabic: "publicIdMobileArabic",
} as const;

type ImageField = keyof typeof PUBLIC_ID_KEY;

// Sizes match the homepage hero: 2:1 on desktop; on phones the mobile image fills the
// screen below the navbar (cropped top/bottom on shorter phones), but only when every
// active banner has one — otherwise phones show the desktop images at 2:1.
const DESKTOP_HINT = "Recommended 2880 × 1440 px (2:1). JPG, PNG or WebP, max 2 MB.";
const MOBILE_HINT =
  "Recommended 1080 × 1920 px (9:16). Keep text and logos inside the centre 1080 × 1500, as the top and bottom may be cropped on shorter phones. Max 2 MB. Phones use mobile images only when every active banner has one.";

const SLOTS: { field: ImageField; label: string; ratio: number; hint: string }[] = [
  { field: "imageUrlEnglish", label: "Desktop image (English)", ratio: 2, hint: DESKTOP_HINT },
  { field: "imageMobileUrlEnglish", label: "Mobile image (English)", ratio: 9 / 16, hint: MOBILE_HINT },
  { field: "imageUrlArabic", label: "Desktop image (Arabic)", ratio: 2, hint: DESKTOP_HINT },
  { field: "imageMobileUrlArabic", label: "Mobile image (Arabic)", ratio: 9 / 16, hint: MOBILE_HINT },
];

export default function BannerForm({
  open,
  onOpenChange,
  onSave,
  initial,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (payload: BannerPayload) => Promise<void> | void;
  initial?: BannerPayload | null;
}) {
  const [form, setForm] = useState<BannerPayload>({ titleEnglish: "", status: "active" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletedPublicIds, setDeletedPublicIds] = useState<string[]>([]);

  useEffect(() => {
    if (initial) setForm(initial);
    else setForm({ titleEnglish: "", status: "active" });
    setDeletedPublicIds([]);
  }, [initial, open]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target as HTMLInputElement;
    setForm((s) => ({ ...s, [name]: value }));
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, files } = e.target;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    setUploading(true);
    
    try {
      const formData = new FormData();
      formData.append("image", file);
      
      const response = await api.post<{ 
        message: string; 
        image: { 
          url: string; 
          publicId: string; 
          width: number; 
          height: number; 
          size: number; 
          format: string; 
        } 
      }>("/admin/general/upload-image", formData);
      
      const fieldKey = name as ImageField;
      const publicIdKey = PUBLIC_ID_KEY[fieldKey];

      setForm((s) => ({
        ...s,
        [fieldKey]: response.image.url,
        [publicIdKey]: response.image.publicId,
      }));
    } catch (error) {
      console.error("Failed to upload image:", error);
      alert(error instanceof Error ? error.message : "Failed to upload image");
    } finally {
      setUploading(false);
      // Clear the file input
      e.target.value = "";
    }
  };

  const deleteImage = (imageType: ImageField) => {
    const publicIdKey = PUBLIC_ID_KEY[imageType];
    const publicId = form[publicIdKey];
    
    if (publicId && !deletedPublicIds.includes(publicId)) {
      setDeletedPublicIds((prev) => [...prev, publicId]);
    }
    
    // "" rather than undefined: JSON drops undefined, so the saved banner would keep the image.
    setForm((s) => ({ ...s, [imageType]: "", [publicIdKey]: "" }));
  };

  const submit = async () => {
    setSaving(true);
    try {
      await onSave(form);
      // Removed images are deleted only once the saved banner no longer uses them.
      Promise.allSettled(
        deletedPublicIds.map((publicId) => api.delete(`/admin/general/delete-image`, { publicId }))
      );
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save banner");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{initial?._id ? "Edit Banner" : "Create Banner"}</DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 overflow-auto">
          <div className="space-y-3 mt-2 pr-4">
            <div>
              <label className="block text-sm text-muted-foreground mb-1">Name</label>
            <Input name="name" value={form.name || ""} onChange={handleChange} />
          </div>

          <div>
            <label className="block text-sm text-muted-foreground mb-1">Link (optional)</label>
            <Input name="linkUrl" value={form.linkUrl ?? ""} onChange={handleChange} placeholder="/brands?brand=…" dir="ltr" />
            <p className="mt-1 text-xs text-muted-foreground">
              Page that opens when the banner is clicked: a path on this site starting with “/”. Leave empty for no link.
            </p>
          </div>

          {SLOTS.map(({ field, label, ratio, hint }) => (
            <ImageSlot
              key={field}
              label={label}
              name={field}
              src={form[field]}
              ratio={ratio}
              hint={hint}
              uploading={uploading}
              onFile={handleFile}
              onRemove={() => deleteImage(field)}
            />
          ))}

          <div>
            <label className="block text-sm text-muted-foreground mb-1">Status</label>
            <select name="status" value={form.status} onChange={(e) => setForm((s) => ({ ...s, status: e.target.value as any }))} className="w-full rounded-md border border-input bg-transparent px-3 py-2">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          </div>
        </ScrollArea>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={uploading}>Cancel</Button>
          </DialogClose>
          <Button onClick={submit} disabled={saving || uploading}>{saving ? 'Saving...' : uploading ? 'Uploading...' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
