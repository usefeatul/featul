"use client";

import React from "react";
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@featul/ui/components/avatar";
import SettingsCard from "@/components/global/SettingsCard";
import { useQueryClient } from "@tanstack/react-query";
import { getInitials, getDisplayUser } from "@/utils/user";
import { toast } from "sonner";
import { authClient } from "@featul/auth/client";
import { client } from "@featul/api/client";
import {
  ALLOWED_IMAGE_TYPES,
  getImageUploadValidationError,
} from "@/hooks/useSignedUpload";
import { Button } from "@featul/ui/components/button";
import { updateAccountUserInCache } from "./cache";
import { useSettingsPlain } from "@/components/settings/global/plain";
import { accountQueryKeys } from "./keys";

type AvatarUploadProps = {
  initialUser?: { name?: string; email?: string; image?: string | null } | null;
};

export default function AvatarUpload({ initialUser }: AvatarUploadProps) {
  const queryClient = useQueryClient();
  const plain = useSettingsPlain();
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
      const toastId = toast.loading("Uploading avatar...");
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
          throw new Error(error.message || "Failed to save avatar");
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
        toast.success("Avatar updated", { id: toastId });
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Failed to upload avatar";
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

  const fileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept={ALLOWED_IMAGE_TYPES.join(",")}
      className="hidden"
      onChange={onAvatarInputChange}
    />
  );

  if (plain) {
    // Window: the picture itself, then a plain button to change it.
    return (
      <SettingsCard layout="row" title="Avatar" description="Shown on your requests, comments and replies.">
        <div className="flex items-center gap-2.5">
          <Avatar className="size-[30px]">
            {image.trim() || d.image ? <AvatarImage src={image.trim() || d.image || ""} alt={d.name} /> : null}
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          <Button
            type="button"
            variant="card"
            onClick={pickImage}
            onDrop={onAvatarDrop}
            onDragOver={onAvatarDragOver}
            disabled={uploadingImage}
          >
            {uploadingImage ? "Uploading…" : "Change"}
          </Button>
          {fileInput}
        </div>
      </SettingsCard>
    );
  }

  return (
    <SettingsCard
      layout="row"
      title="Avatar"
      description="This is your public display avatar."
    >
      <div className="flex items-center gap-2">
        <Button
          type="button"
          onClick={pickImage}
          onDrop={onAvatarDrop}
          onDragOver={onAvatarDragOver}
          aria-label="Change avatar"
          disabled={uploadingImage}
          variant="plain"
          size="sm"
          className="relative bg-muted border ring-1 ring-border overflow-hidden"
        >
          <span className="flex items-center gap-2">
            <Avatar className="size-5">
              {image.trim() || d.image ? (
                <AvatarImage src={image.trim() || d.image || ""} alt={d.name} />
              ) : null}
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
            <span>Change Avatar</span>
          </span>
        </Button>
        {fileInput}
      </div>
    </SettingsCard>
  );
}
