"use client";

import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import ImageSlot from "@/components/ImageSlot";
import { ScrollArea } from "@/components/ui/scroll-area";
import toast from "react-hot-toast";
import { api } from "@/utils/api";

type BrandPayload = {
  _id?: string;
  nameEnglish: string;
  nameArabic?: string;
  descriptionEnglish?: string;
  descriptionArabic?: string;
  logoUrlEnglish?: string;
  logoUrlArabic?: string;
  logoPublicIdEnglish?: string;
  logoPublicIdArabic?: string;
  brandImageEnglish?: string;
  brandMobileImageEnglish?: string;
  brandImageArabic?: string;
  brandMobileImageArabic?: string;
  brandImagePublicIdEnglish?: string;
  brandMobileImagePublicIdEnglish?: string;
  brandImagePublicIdArabic?: string;
  brandMobileImagePublicIdArabic?: string;
  status?: "active" | "inactive";
};

// Sizes match the homepage brand slider: 2:1 on desktop, 4:5 on phones (shown uncropped).
const BANNER_HINT = "Recommended 2880 × 1440 px (2:1). Keep key content inside the centre 2000 × 1000, as wide screens crop the edges. Max 2 MB.";
const MOBILE_HINT = "Recommended 1080 × 1350 px (4:5). Max 2 MB.";
const LOGO_HINT = "Recommended 800 × 800 px (1:1), transparent PNG or WebP. Max 2 MB.";

const IMAGE_SLOTS = [
  { field: "logoUrlEnglish", publicIdKey: "logoPublicIdEnglish", label: "Logo (English)", ratio: 1, hint: LOGO_HINT },
  { field: "logoUrlArabic", publicIdKey: "logoPublicIdArabic", label: "Logo (Arabic)", ratio: 1, hint: LOGO_HINT },
  { field: "brandImageEnglish", publicIdKey: "brandImagePublicIdEnglish", label: "Brand Image (English)", ratio: 2, hint: BANNER_HINT },
  { field: "brandMobileImageEnglish", publicIdKey: "brandMobileImagePublicIdEnglish", label: "Brand Image Mobile (English)", ratio: 4 / 5, hint: MOBILE_HINT },
  { field: "brandImageArabic", publicIdKey: "brandImagePublicIdArabic", label: "Brand Image (Arabic)", ratio: 2, hint: BANNER_HINT },
  { field: "brandMobileImageArabic", publicIdKey: "brandMobileImagePublicIdArabic", label: "Brand Image Mobile (Arabic)", ratio: 4 / 5, hint: MOBILE_HINT },
] as const;

export default function BrandForm({
  open,
  onOpenChange,
  onSave,
  initial,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (payload: BrandPayload) => Promise<void> | void;
  initial?: BrandPayload | null;
}) {
  const [form, setForm] = useState<BrandPayload>({ nameEnglish: "", status: "active" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletedPublicIds, setDeletedPublicIds] = useState<string[]>([]);

  useEffect(() => {
    if (initial) setForm(initial);
    else setForm({ nameEnglish: "", status: "active" });
    setDeletedPublicIds([]);
  }, [initial, open]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target as HTMLInputElement;
    setForm((s) => ({ ...s, [name]: value }));
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, files } = e.target as HTMLInputElement;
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
        };
      }>("/admin/general/upload-image", formData);

      const fieldKey = name as "logoUrlEnglish" | "logoUrlArabic" | "brandImageEnglish" | "brandMobileImageEnglish" | "brandImageArabic" | "brandMobileImageArabic";
      const publicIdKey = name === "logoUrlEnglish" ? "logoPublicIdEnglish" : name === "logoUrlArabic" ? "logoPublicIdArabic" : name === "brandImageEnglish" ? "brandImagePublicIdEnglish" : name === "brandMobileImageEnglish" ? "brandMobileImagePublicIdEnglish" : name === "brandImageArabic" ? "brandImagePublicIdArabic" : "brandMobileImagePublicIdArabic";

      setForm((s) => ({
        ...s,
        [fieldKey]: response.image.url,
        [publicIdKey]: response.image.publicId,
      }));
    } catch (error) {
      console.error("Failed to upload image:", error);
      alert("Failed to upload image");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const deleteImage = (
    imageKey: "logoUrlEnglish" | "logoUrlArabic" | "brandImageEnglish" | "brandImageArabic"  | "brandMobileImageEnglish" | "brandMobileImageArabic",
    publicIdKey: "logoPublicIdEnglish" | "logoPublicIdArabic" | "brandImagePublicIdEnglish" | "brandImagePublicIdArabic" | "brandMobileImagePublicIdEnglish" | "brandMobileImagePublicIdArabic",
  ) => {
    const publicId = form[publicIdKey];

    if (publicId && !deletedPublicIds.includes(publicId)) {
      setDeletedPublicIds((prev) => [...prev, publicId]);
    }

    setForm((s) => ({ ...s, [imageKey]: undefined, [publicIdKey]: undefined }));
  };

  const submit = async () => {
    setSaving(true);
    try {
      await onSave(form);
      // Removed images are deleted only once the saved brand no longer uses them.
      Promise.allSettled(
        deletedPublicIds.map((publicId) => api.delete(`/admin/general/delete-image`, { publicId }))
      );
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save brand");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{initial?._id ? "Edit Brand" : "Create Brand"}</DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 overflow-auto">
          <div className="space-y-3 mt-2 pr-4">
            <div>
              <label className="block text-sm text-muted-foreground mb-1">Name (English)</label>
              <Input name="nameEnglish" value={form.nameEnglish} onChange={handleChange} />
            </div>

            <div>
              <label className="block text-sm text-muted-foreground mb-1">Name (Arabic)</label>
              <Input name="nameArabic" value={form.nameArabic || ""} onChange={handleChange} dir="rtl" lang="ar" className="text-right" />
            </div>

            {IMAGE_SLOTS.map(({ field, publicIdKey, label, ratio, hint }) => (
              <ImageSlot
                key={field}
                label={label}
                name={field}
                src={form[field]}
                ratio={ratio}
                hint={hint}
                uploading={uploading}
                onFile={handleFile}
                onRemove={() => deleteImage(field, publicIdKey)}
              />
            ))}

            <div>
              <label className="block text-sm text-muted-foreground mb-1">Description (English)</label>
              <Textarea name="descriptionEnglish" value={form.descriptionEnglish || ""} onChange={handleChange} />
            </div>

            <div>
              <label className="block text-sm text-muted-foreground mb-1">Description (Arabic)</label>
              <Textarea name="descriptionArabic" value={form.descriptionArabic || ""} onChange={handleChange} dir="rtl" lang="ar" className="text-right" />
            </div>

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
          <Button onClick={submit} disabled={saving || uploading}>{saving ? "Saving..." : uploading ? "Uploading..." : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
