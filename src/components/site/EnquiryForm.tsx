"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const spaceTypes = ["A home", "A holiday home", "A workspace", "Something else"] as const;

const fieldClass =
  "w-full border-b border-ink/20 bg-transparent py-3 text-lg outline-none transition-colors duration-300 placeholder:text-smoke/60 focus:border-ink";

/**
 * Enquiry form with no backend: it writes a tidy email in the visitor's own
 * mail app, addressed to the studio. Nothing is stored or sent by the site.
 */
export function EnquiryForm() {
  const [name, setName] = useState("");
  const [space, setSpace] = useState<string>("");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !message.trim()) {
      setError("Add your name and a few words about the space.");
      return;
    }
    setError("");
    const subject = `New project enquiry from ${name.trim()}`;
    const details = [
      `Name: ${name.trim()}`,
      space ? `Space: ${space}` : "",
      location.trim() ? `Location: ${location.trim()}` : "",
    ].filter(Boolean);
    const body = [...details, "", message.trim()].join("\n");
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-9">
      <div>
        <label htmlFor="enquiry-name" className="note text-smoke">
          Your name
        </label>
        <input
          id="enquiry-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="name"
          className={fieldClass}
        />
      </div>

      <fieldset>
        <legend className="note text-smoke">What are we designing?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {spaceTypes.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={space === type}
              onClick={() => setSpace(space === type ? "" : type)}
              className={cn(
                "rounded-full border px-4.5 py-2 transition-colors duration-300",
                space === type ? "border-ink bg-ink text-chalk" : "border-ink/20 hover:border-ink",
              )}
            >
              {type}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="enquiry-location" className="note text-smoke">
          Where is it?
        </label>
        <input
          id="enquiry-location"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder="Dubai Marina, Jumeirah, Abu Dhabi…"
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="enquiry-message" className="note text-smoke">
          Tell us about the space
        </label>
        <textarea
          id="enquiry-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          placeholder="Size, timing, how you want it to feel"
          className={cn(fieldClass, "resize-y")}
        />
      </div>

      <div className="flex flex-col items-start gap-3">
        <button
          type="submit"
          className="group inline-flex h-13 items-center gap-3 rounded-full bg-ink pr-2.5 pl-7 font-medium text-chalk transition-colors duration-300 hover:bg-walnut"
        >
          Write the email
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-chalk text-ink transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-45">
            <ArrowUpRight size={16} strokeWidth={1.75} />
          </span>
        </button>
        <p role="alert" className={cn("note", error ? "text-[#a13a22]" : "text-smoke")}>
          {error || "Opens your email app with everything filled in. You press send."}
        </p>
      </div>
    </form>
  );
}
