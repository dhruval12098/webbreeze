import TextSectionEditor from "../../../../components/common/TextSectionEditor";

export default function RoomDescriptionEditPage() {
  return (
    <TextSectionEditor
      title="Edit Description"
      api="/api/descriptions"
      fields={[
        { name: "title", label: "Description Title", placeholder: "Enter description title" },
        { name: "content", label: "Description Content", rows: 5, placeholder: "Enter room description" },
      ]}
    />
  );
}
