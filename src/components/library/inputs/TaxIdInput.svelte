<script lang="ts">
    import { twJoin, twMerge, type ClassNameValue } from "tailwind-merge";

    import Select from "./Select.svelte";
    import { locale, t } from "../../../i18n/store";
    import { getDefaultCountry } from "../../../utils/consts";
    import { getCountries, getCountryFlag } from "../../../utils/countries";
    import { isValidTaxId } from "../../../utils/taxId";

    import type { HTMLInputAttributes } from "svelte/elements";

    type OwnerType = "individual" | "organization";
    type ValidationResult = boolean | string | undefined;

    interface Props extends Omit<HTMLInputAttributes, "class" | "value" | "oninput" | "onblur"> {
        value?: string;
        country?: string;
        ownerType?: OwnerType;
        validate?: (value: string, country: string, ownerType?: OwnerType) => ValidationResult;
        labelText?: string;
        countryLabelText?: string;
        countryName?: string;
        countryClass?: ClassNameValue;
        helperText?: string;
        error?: string;
        class?: ClassNameValue;
        onInput?: (value: string) => void;
        onCountryChange?: (country: string) => void;
        onBlur?: () => void;
    }

    let {
        value = $bindable(""),
        country = $bindable(getDefaultCountry()),
        ownerType = undefined,
        validate = undefined,
        id = undefined,
        disabled = false,
        required = false,
        labelText = $t("pages.me.manage.info.taxId"),
        countryLabelText = $t("pages.checkout.register.form.taxIdCountry"),
        countryName = undefined,
        countryClass = "",
        helperText = undefined,
        error = undefined,
        class: classes = "",
        onInput = undefined,
        onCountryChange = undefined,
        onBlur = undefined,
        ...rest
    }: Props = $props();

    const generatedId = $props.id();
    const finalId = $derived(id ?? generatedId);
    const isDisabled = $derived(disabled === true);
    const isRequired = $derived(required === true);
    const countries = $derived(getCountries($locale));
    const invalidMessage = $derived($t("pages.checkout.register.form.validation.taxIdInvalid"));

    let touched = $state(false);

    function checkFormat(idValue: string, countryCode: string): ValidationResult {
        if (validate) {
            return validate(idValue, countryCode, ownerType);
        }

        if (ownerType) {
            return isValidTaxId(countryCode, ownerType, idValue);
        }

        const results = [
            isValidTaxId(countryCode, "individual", idValue),
            isValidTaxId(countryCode, "organization", idValue),
        ];

        return results.every((result) => result === undefined)
            ? undefined
            : results.some((result) => result === true);
    }

    const validationError = $derived.by(() => {
        if (!touched || !value.trim()) return undefined;

        const result = checkFormat(value, country);
        if (result === false) return invalidMessage;
        return typeof result === "string" ? result : undefined;
    });

    const displayedError = $derived(error ?? validationError);

    function handleInput(event: Event) {
        value = (event.currentTarget as HTMLInputElement).value;
        onInput?.(value);
    }

    function handleBlur() {
        touched = true;
        onBlur?.();
    }

    function handleCountryChange(nextCountry: string) {
        country = nextCountry;
        if (value.trim()) touched = true;
        onCountryChange?.(nextCountry);
    }
</script>

<div class="grid gap-4 sm:grid-cols-2">
    <Select
        value={country}
        id={`${finalId}-country`}
        name={countryName}
        labelText={countryLabelText}
        error={displayedError}
        required={isRequired}
        disabled={isDisabled}
        onBlur={handleBlur}
        onChange={handleCountryChange}
        class={twMerge("h-14", countryClass)}
    >
        <option value="">{$t("common.select")}</option>
        {#each countries as { code, name } (code)}
            <option value={code}>{getCountryFlag(code)} {name}</option>
        {/each}
    </Select>

    <div class={twJoin("relative", isDisabled && "opacity-50")}>
        {#if labelText}
            <label
                for={finalId}
                class={twJoin(
                    "text-secondary absolute top-0 left-4 -translate-y-1/2 transform bg-white px-1 text-sm font-medium transition-all",
                    displayedError && "text-tertiary",
                )}
            >
                {labelText}
            </label>
        {/if}
        <input
            {...rest}
            id={finalId}
            type="text"
            {value}
            disabled={isDisabled}
            required={isRequired}
            oninput={handleInput}
            onblur={handleBlur}
            aria-invalid={displayedError ? "true" : undefined}
            aria-describedby={displayedError
                ? `${finalId}-error`
                : helperText
                  ? `${finalId}-helper`
                  : undefined}
            class={twMerge(
                "border-secondary text-content focus-within:ring-secondary h-14 w-full rounded-lg border bg-white p-4 text-base transition-all outline-none placeholder:text-gray-400",
                displayedError && "border-tertiary text-tertiary placeholder:text-tertiary/60",
                isDisabled && "cursor-not-allowed",
                classes,
            )}
        />
        {#if displayedError || helperText}
            <span
                id={displayedError ? `${finalId}-error` : `${finalId}-helper`}
                class={twJoin(
                    "ml-4 block text-xs",
                    displayedError ? "text-tertiary" : "text-gray-500",
                )}
            >
                {displayedError || helperText}
            </span>
        {/if}
    </div>
</div>
