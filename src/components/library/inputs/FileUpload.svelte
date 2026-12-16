<script lang="ts">
    import { twJoin, twMerge, type ClassNameValue } from "tailwind-merge";

    import { t } from "../../../i18n/store";
    import { formatFileSize } from "../../../utils/media/formatFileSize";
    import { uploadImage } from "../../../utils/media/imageUpload";
    import UploadFileIcon from "../../icons/actions/UploadFile.svelte";
    import CloseIcon from "../../icons/navigation/Close.svelte";
    import WarningIcon from "../../icons/status/Warning.svelte";
    import Button from "../buttons/Button.svelte";

    import type { UploadedObject } from "../../../utils/media/objectStorage.types";

    let {
        accept = ["image/png", "image/jpeg", "video/mp4", "video/quicktime"],
        files = $bindable<UploadedObject[]>([]),
        multiple = true,
        onUpload,
        ariaLabel = "Upload files",
        placeholder,
        error,
        helperText,
        labelText,
        dropzoneClass = "",
        maxSizeMB,
        class: className = "",
    }: {
        accept?: string[];
        files?: UploadedObject[];
        multiple?: boolean;
        onUpload?: (file: UploadedObject) => void;
        ariaLabel?: string;
        placeholder?: string;
        error?: string;
        helperText?: string;
        labelText?: string;
        dropzoneClass?: ClassNameValue;
        maxSizeMB?: number;
        class?: ClassNameValue;
    } = $props();

    let isDragging = $state(false);
    let uploading = $state<Map<string, number>>(new Map());
    let deleting = $state<Set<string>>(new Set());

    const maxSize = import.meta.env.PUBLIC_DEFAULT_MAXSIZE;

    const fileLimit = $derived(maxSizeMB ? maxSizeMB * 1024 * 1024 : Number(maxSize) || Infinity);

    const inputId = $props.id();

    const mimeExtensions: Record<string, string> = {
        "image/png": ".png",
        "image/jpeg": ".jpg",
        "application/pdf": ".pdf",
        "video/mp4": ".mp4",
        "video/quicktime": ".mov",
    };

    let supportedTypes = $derived(
        accept.map((mime: string) => mimeExtensions[mime] ?? `.${mime.split("/")[1]}`).join(", "),
    );

    const hasUploading = $derived(uploading.size > 0);

    function validate(file: File) {
        if (file.size > fileLimit) {
            error = `${$t("system.error.file.sizeTooLarge", {
                file: file.name,
                max: formatFileSize(fileLimit),
            })}`;
            return false;
        }

        if (!accept.includes(file.type)) {
            error = `${$t("system.error.file.unsupportedType", { file: file.name })}`;
            return false;
        }

        return true;
    }

    let inputEl = $state<HTMLInputElement>();

    function openPicker(e: MouseEvent) {
        const target = e.target as HTMLElement | null;
        if (target?.closest("label, button, a, input, [role='listitem']")) return;
        inputEl?.click();
    }

    function onKeyDown(e: KeyboardEvent) {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputEl?.click();
        }
    }

    async function uploadFile(file: File) {
        uploading = new Map(uploading).set(file.name, 0);

        try {
            const { url, key } = await uploadImage(file, {
                onBytesProgress: (loaded, total) => {
                    uploading = new Map(uploading).set(
                        file.name,
                        Math.round((loaded / total) * 100),
                    );
                },
            });

            const uploaded: UploadedObject = {
                id: crypto.randomUUID(),
                url,
                key,
                name: file.name,
                size: file.size,
                type: file.type,
            };

            // A single-file upload replaces the previous one. It stays in the bucket: keys are
            // content hashes, so the same image may be in use elsewhere (e.g. the saved avatar)
            files = multiple ? [...files, uploaded] : [uploaded];
            error = undefined;
            onUpload?.(uploaded);
        } catch (err) {
            error = err instanceof Error ? err.message : $t("system.error.file.uploadFailed");
            console.error("File upload error:", err);
        } finally {
            const next = new Map(uploading);
            next.delete(file.name);
            uploading = next;
        }
    }

    async function handleFiles(fileList: FileList | null) {
        if (!fileList) return;

        error = undefined;

        const validFiles = Array.from(fileList).filter(validate);

        for (const file of multiple ? validFiles : validFiles.slice(0, 1)) {
            await uploadFile(file);
        }
    }

    function onInputChange(e: Event) {
        const input = e.currentTarget as HTMLInputElement;
        handleFiles(input.files);
        input.value = "";
    }

    function onDrop(e: DragEvent) {
        e.preventDefault();
        isDragging = false;
        handleFiles(e.dataTransfer?.files ?? null);
    }

    function onDragOver(e: DragEvent) {
        e.preventDefault();
        isDragging = true;
    }

    function onDragLeave() {
        isDragging = false;
    }

    async function handleRemove(id: string) {
        deleting = new Set(deleting).add(id);

        const file = files.find((f: UploadedObject) => f.id === id);
        if (file?.key) {
            try {
                await fetch("/api/upload/delete", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ keyOrUrl: file.key }),
                });
            } catch (err) {
                console.error("Failed to delete file from bucket:", err);
            }
        }

        await new Promise((r) => setTimeout(r, 300));

        const next = new Set(deleting);
        next.delete(id);
        deleting = next;

        files = files.filter((f: UploadedObject) => f.id !== id);
    }

    function isImage(mime: string): boolean {
        return mime.startsWith("image/");
    }
</script>

<div class={twMerge("relative flex flex-col gap-4", className)}>
    <label
        for={inputId}
        class={twJoin(
            "text-secondary absolute top-0 left-4 -translate-y-1/2 transform bg-white px-1 text-sm font-medium transition-all",
            error && "text-tertiary",
        )}
    >
        {labelText}
    </label>
    <!-- Drop Zone -->
    <div
        role="button"
        tabindex="0"
        class={twMerge(
            "w-full rounded-lg border border-dashed p-4 text-center transition",
            isDragging ? "border-secondary/60" : "border-secondary",
            error && "border-tertiary",
        )}
        ondragover={onDragOver}
        ondragleave={onDragLeave}
        ondrop={onDrop}
        onclick={openPicker}
        onkeydown={onKeyDown}
    >
        <input
            bind:this={inputEl}
            type="file"
            {multiple}
            class="hidden"
            id={inputId}
            accept={accept.join(",")}
            aria-label={ariaLabel}
            onchange={onInputChange}
        />

        <!-- A single file, once picked, takes the drop zone's place: drop another or remove it to replace it -->
        <label
            for={inputId}
            class={twMerge(
                "flex h-32 cursor-pointer flex-col justify-center gap-2",
                dropzoneClass,
                !multiple && (files.length > 0 || hasUploading) && "hidden",
            )}
        >
            <UploadFileIcon class={twJoin("size-10 self-center", error && "text-tertiary")} />
            <!-- Text comes from i18n only, so inline markup (e.g. <u>) is safe to render -->
            <p
                class={twJoin(
                    "text-content overflow-hidden text-base font-normal text-ellipsis",
                    error && "text-tertiary",
                )}
            >
                {@html placeholder}
            </p>
        </label>

        <!-- Uploading files -->
        {#if hasUploading}
            <div class={twJoin("flex flex-col gap-3 text-left", multiple && "mt-4")}>
                {#each [...uploading.entries()] as [name, pct]}
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between text-xs">
                            <span class="text-content truncate">{name}</span>
                            <span class="shrink-0 font-medium">{pct}%</span>
                        </div>
                        <div class="bg-secondary/20 h-2 w-full overflow-hidden rounded-full">
                            <div
                                class="bg-secondary h-full rounded-full transition-all duration-300"
                                style="width: {pct}%"
                            ></div>
                        </div>
                    </div>
                {/each}
            </div>
        {/if}

        {#if files.length > 0}
            <div class={twJoin("flex flex-col gap-2 text-left", multiple && "mt-4")} role="list">
                {#each files as file (file.id)}
                    <div
                        class={twMerge(
                            "bg-light-surface border-secondary flex items-center gap-3 rounded-lg border p-3 transition-all duration-300",
                            deleting.has(file.id) && "scale-95 opacity-50",
                        )}
                        role="listitem"
                    >
                        {#if isImage(file.type)}
                            <img
                                src={file.url}
                                alt={file.name}
                                class="h-12 w-12 shrink-0 rounded object-cover"
                            />
                        {:else if file.type.startsWith("video/")}
                            <div
                                class="bg-secondary/20 flex h-12 w-12 shrink-0 items-center justify-center rounded"
                            >
                                <span class="text-xs font-bold">VIDEO</span>
                            </div>
                        {:else}
                            <div
                                class="bg-secondary/20 flex h-12 w-12 shrink-0 items-center justify-center rounded"
                            >
                                <span class="text-xs font-bold">PDF</span>
                            </div>
                        {/if}

                        <div class="min-w-0 flex-1 text-left">
                            <p class="truncate text-sm font-medium">{file.name}</p>
                            <!-- Files listed from a stored URL have no known size. -->
                            {#if file.size > 0}
                                <p class="text-content text-xs">{formatFileSize(file.size)}</p>
                            {/if}
                        </div>

                        <Button
                            type="button"
                            kind="invert"
                            size="sm"
                            onclick={() => handleRemove(file.id)}
                            disabled={deleting.has(file.id)}
                            aria-label={$t("common.remove", { name: file.name })}
                            class="group shrink-0 rounded-full p-1.5 transition-all duration-200 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <CloseIcon
                                class="transition-colors duration-200 group-hover:text-red-600"
                            />
                        </Button>
                    </div>
                {/each}
            </div>
        {/if}
    </div>

    <!-- Constraints -->
    <div class="text-content flex flex-wrap justify-between gap-2 text-sm/4 font-medium">
        <div class="flex items-center gap-2">
            <WarningIcon width="16" height="16" />
            <span>{$t("system.constraint.file.supportedTypes", { types: supportedTypes })}</span>
        </div>
        <span>
            {$t("system.constraint.file.maxAllowedSize", { size: formatFileSize(fileLimit) })}
        </span>
    </div>

    {#if error || helperText}
        <p class={twJoin("ml-4 text-xs", error && "text-tertiary", helperText && "text-gray-500")}>
            {error || helperText}
        </p>
    {/if}
</div>
