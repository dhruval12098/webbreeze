"use client";

import React, { useEffect, useState } from "react";
import ConfirmationDialog from "./ConfirmationDialog";
import { callApi } from "@/app/lib/checkout";

const inputStyle = "w-full px-4 py-2 border border-gray-300 rounded-xl text-gray-800 focus:ring-2 focus:ring-[#0A3D2E] focus:border-transparent";

// Edits one text section of the website. fields: [{ name, label, rows, placeholder }]
export default function TextSectionEditor({ title, api, fields, note }) {
  const [values, setValues] = useState(null); // null until the saved text has arrived
  const [message, setMessage] = useState(null);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    callApi(api).then((result) => {
      if (result.error) setMessage({ error: true, text: `The saved text could not be loaded: ${result.error}` });
      else setValues(result.data || {});
    });
  }, [api]);

  const save = async () => {
    setAsking(false);
    setSaving(true);
    const result = await callApi(api, Object.fromEntries(fields.map(({ name }) => [name, (values[name] || "").trim()])));
    setSaving(false);
    setMessage(result.error ? { error: true, text: `Not saved: ${result.error}` } : { text: "Saved. The website now shows this text." });
  };

  return (
    <div className="w-full min-h-screen bg-white px-6 py-8">
      <div className="flex items-center gap-4 mb-8">
        <button type="button" onClick={() => window.history.back()} className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
          Back
        </button>
        <h1 className="text-3xl font-semibold tracking-tight text-[#0A3D2E]">{title}</h1>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_4px_18px_rgba(0,0,0,0.05)] p-6 border border-[#0A3D2E15]">
        {message && (
          <p role={message.error ? "alert" : "status"} className={`mb-6 p-3 rounded-xl ${message.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>
            {message.text}
          </p>
        )}
        {!values && !message && <p className="text-gray-600">Loading...</p>}
        {values && (
          <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); setAsking(true); }}>
            {note && <p className="text-sm text-gray-600">{note}</p>}
            {fields.map(({ name, label, rows, placeholder }) => {
              const props = {
                id: `field-${name}`,
                value: values[name] || "",
                placeholder,
                className: inputStyle,
                onChange: (e) => { setValues({ ...values, [name]: e.target.value }); setMessage(null); },
              };
              return (
                <div key={name}>
                  <label htmlFor={props.id} className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  {rows ? <textarea {...props} rows={rows} /> : <input type="text" {...props} />}
                </div>
              );
            })}
            <div className="flex justify-end">
              <button type="submit" disabled={saving} className="bg-[#0A3D2E] text-white px-6 py-2 rounded-xl hover:bg-[#082f24] transition disabled:opacity-60">
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>

      <ConfirmationDialog
        isOpen={asking}
        onClose={() => setAsking(false)}
        onConfirm={save}
        title="Save Changes"
        message="Are you sure? The website will show this text right away."
        confirmText="Save"
        cancelText="Cancel"
        type="info"
      />
    </div>
  );
}
