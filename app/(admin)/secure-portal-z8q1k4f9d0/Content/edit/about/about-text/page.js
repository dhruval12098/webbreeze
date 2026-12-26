import TextSectionEditor from "../../../../components/common/TextSectionEditor";

export default function AboutTextEditPage() {
  return (
    <TextSectionEditor
      title="Edit About Text"
      api="/api/about-text"
      note="This is the text at the top of the About page. Leave a field empty to show the standard text."
      fields={[
        { name: "heading", label: "Heading", placeholder: "Breeze & Grains" },
        { name: "subheading", label: "Subheading", rows: 4, placeholder: "A peaceful homestay tucked along the calm backwaters of Kerala..." },
      ]}
    />
  );
}
