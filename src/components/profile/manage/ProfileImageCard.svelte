<!--
    ProfileImageCard Component

    Profile summary card for /me/manage: banner (the user's image, or teal with brand decoration),
    avatar, display name and upload actions for the avatar and banner images (`onUpload`).
-->
<script lang="ts">
    import { t } from "../../../i18n/store";
    import DefaultAvatar from "../../icons/DefaultAvatar.svelte";
    import WarningIcon from "../../icons/status/Warning.svelte";
    import Button from "../../library/buttons/Button.svelte";
    import Card from "../../library/cards/Card.svelte";
    import ImageUploadModal from "../../library/inputs/ImageUploadModal.svelte";

    import type { User } from "../../../openapi/client";

    interface Props {
        avatar?: string;
        banner?: string;
        onUpload: (field: "avatar" | "banner", url: string) => void;
        displayName: string;
        type: NonNullable<User["type"]>;
        disabled?: boolean;
    }

    let { avatar, banner, onUpload, displayName, type, disabled = false }: Props = $props();

    let openUpload = $state(false);
    let openBannerUpload = $state(false);
</script>

<Card class="relative w-full items-start gap-10 overflow-hidden p-8 lg:w-138">
    <!-- Banner -->
    <div class="bg-primary absolute inset-x-0 top-0 h-40 overflow-hidden rounded-t-4xl">
        {#if banner}
            <img
                src={banner}
                alt={$t("pages.me.manage.profile.bannerAlt")}
                class="size-full object-cover"
            />
        {:else}
            <img
                src="/images/brand/goteo-drop.svg"
                alt=""
                aria-hidden="true"
                class="absolute -top-63.25 left-44.75 h-142 w-100 max-w-none"
            />
        {/if}
    </div>

    <div class="relative flex w-full flex-col gap-6">
        {#if avatar}
            <img
                src={avatar}
                alt={$t("pages.me.manage.profile.avatarAlt")}
                class="size-40 rounded-2xl object-cover"
            />
        {:else}
            <DefaultAvatar width="160" height="160" class="size-40 rounded-2xl" />
        {/if}
        <div class="flex flex-col">
            <p class="text-secondary text-2xl leading-8 font-bold">{displayName}</p>
            <p class="text-content text-base leading-6">
                {$t(`pages.me.manage.profile.type.${type}`)}
            </p>
        </div>
    </div>

    <div class="flex w-full flex-col gap-2">
        <Button kind="ghost" class="w-full" onclick={() => (openUpload = true)} {disabled}>
            {$t("pages.me.manage.profile.uploadImage")}
        </Button>
        <Button kind="ghost" class="w-full" onclick={() => (openBannerUpload = true)} {disabled}>
            {$t("pages.me.manage.profile.uploadBanner")}
        </Button>
        <!-- Inline icon: in a flex row the wrapped text takes the full width and leaves a gap -->
        <p class="text-content text-center text-sm/4 font-medium">
            <WarningIcon width="16" height="16" class="inline align-[-5px]" />
            {$t("pages.me.manage.profile.bannerHint")}
        </p>
    </div>
</Card>

<ImageUploadModal
    bind:open={openUpload}
    multiple={false}
    accept={["image/png", "image/jpeg", "image/webp"]}
    recommendedSize="400x400px"
    onConfirm={([file]) => file && onUpload("avatar", file.url)}
/>

<ImageUploadModal
    bind:open={openBannerUpload}
    multiple={false}
    accept={["image/png", "image/jpeg", "image/webp"]}
    recommendedSize="1440 × 400 px (18:5)"
    onConfirm={([file]) => file && onUpload("banner", file.url)}
/>
