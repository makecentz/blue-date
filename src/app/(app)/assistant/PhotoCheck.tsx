"use client";

import { useRef, useState } from "react";
import { ImageIcon } from "@phosphor-icons/react";

export function PhotoCheck() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const generation = useRef(0);
  async function inspect(file: File) {
    const token = ++generation.current;
    setReady(false);
    setMessage("");
    if (file.size > 12_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))
      return setMessage("Choose a JPEG, PNG or WebP photo up to 12 MB.");
    try {
      const bitmap = await createImageBitmap(file);
      if (!canvas.current || token !== generation.current) {
        bitmap.close();
        return;
      }
      const ctx = canvas.current.getContext("2d")!;
      const { width, height } = bitmap;
      const crop = Math.min(width, height * 0.8);
      ctx.drawImage(bitmap, (width - crop) / 2, (height - crop * 1.25) / 2, crop, crop * 1.25, 0, 0, 320, 400);
      bitmap.close();
      const pixels = ctx.getImageData(0, 0, 320, 400).data;
      let sum = 0;
      for (let i = 0; i < pixels.length; i += 4)
        sum += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
      const brightness = sum / (320 * 400);
      const lighting =
        brightness < 70
          ? "The photo looks dark overall. Try soft daylight near a window."
          : brightness > 205
            ? "This photo is very bright. Try indirect light to keep detail."
            : "The overall brightness is in a midrange. Check that your face is clearly lit.";
      setReady(true);
      setMessage(
        width +
          " × " +
          height +
          " px. " +
          (crop < 640 ? "A higher-resolution original may look clearer. " : "") +
          lighting,
      );
    } catch {
      if (token === generation.current) setMessage("This photo couldn’t be opened. Try another file.");
    }
  }
  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-blue bg-ice px-4 py-6 font-bold text-blue focus-within:ring-2">
        <ImageIcon size={22} />
        Choose a photo
        <input
          type="file"
          className="sr-only"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const photo = e.target.files?.[0];
            e.target.value = "";
            if (photo) void inspect(photo);
          }}
        />
      </label>
      <canvas
        aria-label="Sample four by five crop"
        hidden={!ready}
        ref={canvas}
        width="320"
        height="400"
        className="mx-auto w-full max-w-56 rounded-2xl"
      />
      <p className="text-sm leading-relaxed" role="status">
        {message}
      </p>
      {ready && (
        <button
          onClick={() => {
            generation.current++;
            setReady(false);
            setMessage("");
            canvas.current?.getContext("2d")?.clearRect(0, 0, 320, 400);
          }}
          className="text-sm font-bold text-blue"
        >
          Clear photo
        </button>
      )}
      <p className="text-sm text-steel">
        This 4∶5 preview stays on your device. Check the edges for addresses, work badges and bystanders before
        uploading a profile picture.
      </p>
    </div>
  );
}
