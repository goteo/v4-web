<script module>
    import { defineMeta } from "@storybook/addon-svelte-csf";

    import TaxIdInput from "./TaxIdInput.svelte";

    const { Story } = defineMeta({
        component: TaxIdInput,
        title: "Library/TaxIdInput",
        tags: ["autodocs"],
        args: {
            country: "ES",
            value: "",
        },
        argTypes: {
            disabled: { control: "boolean" },
            required: { control: "boolean" },
            validate: { control: false },
        },
    });
</script>

<Story name="Default" />

<Story
    name="WithLabelAndHelperText"
    args={{ labelText: "NIF/NIE", helperText: "Número de documento" }}
/>

<Story name="Organization" args={{ ownerType: "organization", value: "B12345678" }} />

<Story
    name="WithError"
    args={{ error: "El número no tiene un formato válido para el país seleccionado" }}
/>

<Story
    name="CustomValidation"
    args={{
        validate: (value) => (value.length === 6 ? true : "Debe tener 6 caracteres"),
    }}
/>

<Story name="Disabled" args={{ disabled: true, value: "12345678Z" }} />
