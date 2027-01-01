"use client";

import React from "react";
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@featul/ui/components/avatar";
import { useQueryClient } from "@tanstack/react-query";
import { getInitials, getDisplayUser } from "@/utils/user";
import { toast } from "sonner";
import { authClient } from "@featul/auth/client";
import { client } from "@featul/api/client";
import {
  ALLOWED_IMAGE_TYPES,
  getImageUploadValidationError,
} from "@/hooks/useSignedUpload";
import { cn } from "@featul/ui/lib/utils";
import { AccountIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { PropertyRow, propertyValueClass } from "@/components/settings/global/properties";
import { updateAccountUserInCache } from "./cache";
import { accountQueryKeys } from "./keys";

type AvatarUploadProps = {
  initialUser?: { name?: string; email?: string; image?: string | null } | null;
};

/** Profile → Photo: your picture, and a click (or a dropped image) changes it. */
export default function AvatarUpload({ initialUser }: AvatarUploadProps) {
  const queryClient = useQueryClient();
  const [image, setImage] = React.useState(() =>
    String(initialUser?.image || ""),
  );
  const [uploadingImage, setUploadingImage] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const d = getDisplayUser(initialUser || undefined);
  const initials = getInitials(d.name || "U");

  const onAvatarFile = React.useCallback(
    async (file: File) => {
      const validationError = getImageUploadValidationError(file);
      if (validationError) {
        toast.error(validationError);
        return;
      }

      const previousImage = image;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImage(reader.result);
        }
      };
      reader.readAsDataURL(file);

      setUploadingImage(true);
      const toastId = toast.loading("Uploading photo…");
      try {
        const res = await client.storage.getAvatarUploadUrl.$post({
          fileName: file.name,
          contentType: file.type,
          fileSize: file.size,
        });
        const jsonData = (await res.json()) as {
          uploadUrl?: string;
          publicUrl?: string;
        };
        const uploadUrl = jsonData.uploadUrl;
        const publicUrl = jsonData.publicUrl;
        if (!uploadUrl || !publicUrl) {
          throw new Error("Upload failed");
        }

        const put = await fetch(uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });
        if (!put.ok) {
          throw new Error("Upload failed");
        }

        const { error, data: updated } = await authClient.updateUser({
          image: publicUrl,
        });
        if (error) {
          throw new Error(error.message || "Couldn't save the photo");
        }
        const cachedUser = queryClient.getQueryData<{
          user: {
            name?: string;
            email?: string;
            image?: string | null;
          } | null;
        }>(accountQueryKeys.me)?.user;
        const updatedUser =
          updated && typeof updated === "object" && "user" in updated
            ? (updated.user as {
                name?: string;
                email?: string;
                image?: string | null;
              })
            : { ...(cachedUser || initialUser || {}), image: publicUrl };
        setImage(publicUrl);
        try {
          updateAccountUserInCache(queryClient, {
            ...updatedUser,
            image: publicUrl,
          });
        } catch (e: unknown) {
          console.error(e);
        }
        toast.success("Photo updated", { id: toastId });
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Couldn't upload the photo";
        toast.error(msg, { id: toastId });
        setImage(previousImage);
      } finally {
        setUploadingImage(false);
      }
    },
    [image, initialUser, queryClient],
  );

  const pickImage = React.useCallback(() => {
    if (uploadingImage) return;
    fileInputRef.current?.click();
  }, [uploadingImage]);

  const onAvatarDrop: React.DragEventHandler<HTMLButtonElement> =
    React.useCallback(
      (e) => {
        e.preventDefault();
        if (uploadingImage) return;
        const file = e.dataTransfer.files?.[0];
        if (file) void onAvatarFile(file);
      },
      [uploadingImage, onAvatarFile],
    );

  const onAvatarDragOver: React.DragEventHandler<HTMLButtonElement> =
    React.useCallback((e) => {
      e.preventDefault();
    }, []);

  const onAvatarInputChange: React.ChangeEventHandler<HTMLInputElement> =
    React.useCallback(
      (e) => {
        const f = e.currentTarget.files?.[0];
        if (f) void onAvatarFile(f);
      },
      [onAvatarFile],
    );

  return (
    <PropertyRow icon={AccountIcon} label="Photo">
      <button
        type="button"
        onClick={pickImage}
        onDrop={onAvatarDrop}
        onDragOver={onAvatarDragOver}
        disabled={uploadingImage}
        aria-label="Change photo"
        className={cn(propertyValueClass, "gap-2.5")}
      >
        <Avatar className="size-7">
          {image.trim() || d.image ? <AvatarImage src={image.trim() || d.image || ""} alt={d.name} /> : null}
          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
        </Avatar>
        <span className={notion.label}>{uploadingImage ? "Uploading…" : "Click to change"}</span>
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        className="hidden"
        onChange={onAvatarInputChange}
      />
    </PropertyRow>
  );
}
