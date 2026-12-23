import React, { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import {
  generateRobotsTxt,
  normalizeRoutePath,
  type RedirectRecord,
  type SiteSettings,
} from "@lololabs/easyblocks-core";

export interface SiteSeoModalProps {
  isOpen: boolean;
  siteSettings: SiteSettings;
  redirects: RedirectRecord[];
  onClose: () => void;
  onSaveSiteSettings: (next: SiteSettings) => void | Promise<void>;
  onCreateRedirect?: (
    payload: Omit<RedirectRecord, "id" | "createdAt">
  ) => void | Promise<void>;
  onToggleRedirect?: (redirect: RedirectRecord) => void | Promise<void>;
  onDeleteRedirect?: (id: string) => void | Promise<void>;
}

type ModalTab = "branding" | "redirects" | "crawlers";
type RedirectStatusCode = RedirectRecord["statusCode"];

const DEFAULT_DISALLOW_PATHS = ["/studio", "/canvas", "/preview", "/api"];

function normalizeRedirectTarget(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return normalizeRoutePath(trimmed);
}

function parseLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function getRedirectTypeLabel(code: RedirectStatusCode): string {
  if (code === 301 || code === 308) return "Permanent";
  return "Temporary";
}

function CloseIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{
        transform: open ? "rotate(180deg)" : "rotate(0deg)",
        transition: "transform 160ms ease",
      }}
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6.4" />
      <path d="M8 7.3v3.5M8 4.9h.01" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0, color: "#64748b" }}
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 4h11M6 4V2.5h4V4M4.5 4l.6 9.5h5.8L11.5 4" />
    </svg>
  );
}

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(9, 9, 11, 0.45);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
    "Segoe UI", sans-serif;
  font-size: 12.5px;
  color: #18181b;

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
`;

const Dialog = styled.div`
  width: min(680px, 100%);
  max-height: min(86vh, 720px);
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border: 1px solid #e4e4e7;
  border-radius: 10px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.14);
  overflow: hidden;
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid #e4e4e7;
  flex-shrink: 0;
`;

const HeaderText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const ModalTitle = styled.h2`
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #18181b;
  letter-spacing: -0.01em;
`;

const ModalSubtitle = styled.p`
  margin: 0;
  font-size: 12px;
  color: #71717a;
`;

const CloseButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #71717a;
  cursor: pointer;

  &:hover {
    background: #f4f4f5;
    color: #18181b;
  }
`;

const TabBar = styled.div`
  display: flex;
  gap: 4px;
  padding: 6px 18px;
  background: #fafafa;
  border-bottom: 1px solid #e4e4e7;
  overflow-x: auto;
  flex-shrink: 0;
`;

const TabButton = styled.button<{ $active: boolean }>`
  border: 1px solid ${({ $active }) => ($active ? "#e4e4e7" : "transparent")};
  background: ${({ $active }) => ($active ? "#ffffff" : "transparent")};
  height: 28px;
  padding: 0 11px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: 500;
  color: ${({ $active }) => ($active ? "#18181b" : "#71717a")};
  box-shadow: ${({ $active }) =>
    $active ? "0 1px 2px rgba(0, 0, 0, 0.04)" : "none"};
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;

  &:hover {
    color: #18181b;
    background: ${({ $active }) => ($active ? "#ffffff" : "#f4f4f5")};
  }
`;

const ModalBody = styled.div`
  flex: 1 1 0%;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding: 16px 18px;
  scrollbar-width: thin;
  scrollbar-color: #d4d4d8 transparent;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: #d4d4d8;
    border-radius: 999px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: #a1a1aa;
  }
`;

const ModalBodyContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 8px;
`;

const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex-shrink: 0;
  padding: 14px;
  border: 1px solid #e4e4e7;
  border-radius: 8px;
  background: #fafafa;
`;

const SectionTitle = styled.h3`
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: #18181b;
`;

const TwoColGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex-shrink: 0;
`;

const FieldLabel = styled.label`
  font-size: 12px;
  font-weight: 500;
  color: #18181b;
`;

const TextInput = styled.input`
  width: 100%;
  padding: 7px 10px;
  border: 1px solid #e4e4e7;
  border-radius: 6px;
  background: #ffffff;
  color: #18181b;
  font-size: 12.5px;
  font-family: inherit;
  outline: none;

  &::placeholder {
    color: #a1a1aa;
  }

  &:focus {
    border-color: #71717a;
    box-shadow: 0 0 0 2px rgba(24, 24, 27, 0.06);
  }
`;

const TextArea = styled.textarea`
  width: 100%;
  min-height: 70px;
  padding: 7px 10px;
  border: 1px solid #e4e4e7;
  border-radius: 6px;
  background: #ffffff;
  color: #18181b;
  font-size: 12.5px;
  font-family: inherit;
  line-height: 1.45;
  resize: vertical;
  outline: none;

  &::placeholder {
    color: #a1a1aa;
  }

  &:focus {
    border-color: #71717a;
    box-shadow: 0 0 0 2px rgba(24, 24, 27, 0.06);
  }
`;

const SelectInput = styled.select`
  width: 100%;
  padding: 7px 10px;
  border: 1px solid #e4e4e7;
  border-radius: 6px;
  background: #ffffff;
  color: #18181b;
  font-size: 12.5px;
  font-family: inherit;
  outline: none;

  &:focus {
    border-color: #71717a;
    box-shadow: 0 0 0 2px rgba(24, 24, 27, 0.06);
  }
`;

const FieldHint = styled.span`
  font-size: 11px;
  color: #71717a;
`;

const Accordion = styled.div`
  border: 1px solid #e4e4e7;
  border-radius: 8px;
  background: #ffffff;
  flex-shrink: 0;
`;

const AccordionTrigger = styled.button<{ $open?: boolean }>`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 11px 14px;
  border: none;
  border-radius: ${({ $open }) => ($open ? "7px 7px 0 0" : "7px")};
  background: #fafafa;
  color: #18181b;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;

  &:hover {
    background: #f4f4f5;
  }
`;

const AccordionBody = styled.div`
  padding: 14px;
  border-top: 1px solid #e4e4e7;
  border-radius: 0 0 7px 7px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const InfoBanner = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  flex-shrink: 0;
  padding: 10px 12px;
  border-radius: 6px;
  border: 1px solid #e4e4e7;
  background: #fafafa;
  color: #52525b;
  font-size: 12px;
  line-height: 1.45;

  svg {
    flex-shrink: 0;
    margin-top: 1px;
    color: #71717a;
  }
`;

const SwitchRow = styled.label`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  user-select: none;
`;

const SwitchText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const SwitchTitle = styled.span`
  font-size: 12.5px;
  font-weight: 500;
  color: #18181b;
`;

const SwitchDesc = styled.span`
  font-size: 11.5px;
  color: #71717a;
`;

const SwitchTrack = styled.span<{ $checked: boolean }>`
  position: relative;
  width: 34px;
  height: 20px;
  border-radius: 999px;
  background: ${({ $checked }) => ($checked ? "#18181b" : "#d4d4d8")};
  transition: background 140ms ease;
  flex-shrink: 0;
`;

const SwitchThumb = styled.span<{ $checked: boolean }>`
  position: absolute;
  top: 2px;
  left: ${({ $checked }) => ($checked ? "16px" : "2px")};
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.16);
  transition: left 140ms ease;
`;

const HiddenSwitchInput = styled.input`
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
  pointer-events: none;

  &:focus-visible + span {
    outline: 2px solid #71717a;
    outline-offset: 2px;
  }
`;

const CheckboxRow = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 500;
  color: #3f3f46;
  cursor: pointer;

  input {
    margin: 0;
    accent-color: #18181b;
  }
`;

const ChipRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
`;

const PathChip = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 5px;
  border: 1px solid #e4e4e7;
  background: #f4f4f5;
  color: #3f3f46;
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
`;

const CodePreview = styled.pre`
  margin: 0;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #27272a;
  background: #18181b;
  color: #e4e4e7;
  font-size: 11px;
  line-height: 1.5;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  overflow-x: auto;
  white-space: pre;
`;

const RedirectForm = styled.form`
  display: grid;
  grid-template-columns: 1fr 1fr 180px auto;
  gap: 10px;
  align-items: end;

  @media (max-width: 680px) {
    grid-template-columns: 1fr;
  }
`;

const ErrorBanner = styled.div`
  padding: 8px 11px;
  border-radius: 6px;
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 12px;
  font-weight: 500;
`;

const TableWrap = styled.div`
  border: 1px solid #e4e4e7;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
  background: #ffffff;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;

  th {
    text-align: left;
    font-size: 11px;
    font-weight: 600;
    color: #52525b;
    padding: 9px 12px;
    background: #fafafa;
    border-bottom: 1px solid #e4e4e7;
  }

  td {
    padding: 9px 12px;
    border-bottom: 1px solid #f4f4f5;
    vertical-align: middle;
  }

  tr:last-child td {
    border-bottom: none;
  }
`;

const RuleCell = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
`;

const MonoPath = styled.span`
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  color: #18181b;
`;

const StatusBadge = styled.span<{ $code: RedirectStatusCode }>`
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 500;
  border: 1px solid #e4e4e7;
  background: #f4f4f5;
  color: #3f3f46;
`;

const DeleteButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: #71717a;
  cursor: pointer;

  &:hover {
    background: #fef2f2;
    color: #b91c1c;
  }
`;

const EmptyState = styled.div`
  padding: 24px;
  text-align: center;
  color: #71717a;
  font-size: 12px;
`;

const ModalFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 18px;
  border-top: 1px solid #e4e4e7;
  background: #fafafa;
  flex-shrink: 0;
`;

const SecondaryButton = styled.button`
  height: 32px;
  padding: 0 14px;
  border-radius: 6px;
  border: 1px solid #e4e4e7;
  background: #ffffff;
  color: #3f3f46;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;

  &:hover {
    background: #f4f4f5;
    color: #18181b;
  }
`;

const PrimaryButton = styled.button`
  height: 32px;
  padding: 0 14px;
  border-radius: 6px;
  border: 1px solid #18181b;
  background: #18181b;
  color: #ffffff;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: #27272a;
    border-color: #27272a;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

export const SiteSeoModal: React.FC<SiteSeoModalProps> = ({
  isOpen,
  siteSettings,
  redirects,
  onClose,
  onSaveSiteSettings,
  onCreateRedirect,
  onToggleRedirect,
  onDeleteRedirect,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>("branding");
  const [draft, setDraft] = useState<SiteSettings>(siteSettings);
  const [sameAsText, setSameAsText] = useState<string>(() =>
    (siteSettings.seo.organization?.sameAs ?? []).join("\n")
  );
  const [disallowText, setDisallowText] = useState<string>(() =>
    (siteSettings.seo.robotsTxt?.disallowPaths ?? DEFAULT_DISALLOW_PATHS).join(
      "\n"
    )
  );
  const [verificationExpanded, setVerificationExpanded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [fromPath, setFromPath] = useState("");
  const [toPath, setToPath] = useState("");
  const [statusCode, setStatusCode] = useState<RedirectStatusCode>(301);
  const [redirectError, setRedirectError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(siteSettings);
    setSameAsText((siteSettings.seo.organization?.sameAs ?? []).join("\n"));
    setDisallowText(
      (
        siteSettings.seo.robotsTxt?.disallowPaths ?? DEFAULT_DISALLOW_PATHS
      ).join("\n")
    );
    setRedirectError(null);
  }, [isOpen, siteSettings]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const robotsDraftPaths = useMemo(
    () => parseLines(disallowText),
    [disallowText]
  );

  const previewSettings = useMemo<SiteSettings>(
    () => ({
      ...draft,
      seo: {
        ...draft.seo,
        organization: {
          ...draft.seo.organization,
          sameAs: parseLines(sameAsText),
        },
        robotsTxt: {
          ...draft.seo.robotsTxt,
          disallowPaths: robotsDraftPaths,
        },
      },
    }),
    [draft, sameAsText, robotsDraftPaths]
  );

  const robotsPreview = useMemo(
    () => generateRobotsTxt({ siteSettings: previewSettings }),
    [previewSettings]
  );

  if (!isOpen) {
    return null;
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const nextSettings: SiteSettings = {
        ...previewSettings,
        siteName: previewSettings.seo.siteName,
        siteUrl: previewSettings.seo.siteUrl,
        updatedAt: new Date().toISOString(),
      };
      await onSaveSiteSettings(nextSettings);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddRedirect = async (event: React.FormEvent) => {
    event.preventDefault();
    setRedirectError(null);

    const trimmedFrom = fromPath.trim();
    const trimmedTo = toPath.trim();

    if (!trimmedFrom || !trimmedTo) {
      setRedirectError("Please enter both an old web link and a new web link.");
      return;
    }

    const normalizedFrom = normalizeRoutePath(trimmedFrom);
    const normalizedTo = normalizeRedirectTarget(trimmedTo);

    if (normalizedFrom === normalizedTo) {
      setRedirectError(
        "A link can't forward to itself (self-loop). Please choose a different new web link."
      );
      return;
    }

    const duplicate = redirects.find(
      (r) => normalizeRoutePath(r.fromPath) === normalizedFrom
    );
    if (duplicate) {
      setRedirectError(
        `A link forwarding rule from "${normalizedFrom}" already exists.`
      );
      return;
    }

    const reverseLoop = redirects.find(
      (r) =>
        normalizeRoutePath(r.fromPath) === normalizedTo &&
        normalizeRedirectTarget(r.toPath) === normalizedFrom
    );
    if (reverseLoop) {
      setRedirectError(
        `This would create a loop with "${reverseLoop.fromPath} → ${reverseLoop.toPath}". Please choose another destination.`
      );
      return;
    }

    await onCreateRedirect?.({
      fromPath: normalizedFrom,
      toPath: normalizedTo,
      statusCode,
      enabled: true,
    });

    setFromPath("");
    setToPath("");
    setStatusCode(301);
  };

  const allowAllCrawlers = draft.seo.robotsTxt?.allowAll !== false;

  return (
    <Overlay
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <Dialog
        role="dialog"
        aria-modal="true"
        aria-label="Site Settings & Google Setup"
      >
        <ModalHeader>
          <HeaderText>
            <ModalTitle>Site Settings &amp; Google Setup</ModalTitle>
            <ModalSubtitle>
              Set up your brand defaults, link forwarding, and search access.
            </ModalSubtitle>
          </HeaderText>
          <CloseButton
            type="button"
            onClick={onClose}
            aria-label="Close site settings"
          >
            <CloseIcon />
          </CloseButton>
        </ModalHeader>

        <TabBar role="tablist" aria-label="Site setup sections">
          <TabButton
            type="button"
            role="tab"
            aria-selected={activeTab === "branding"}
            $active={activeTab === "branding"}
            onClick={() => setActiveTab("branding")}
          >
            Site Info &amp; Branding
          </TabButton>
          <TabButton
            type="button"
            role="tab"
            aria-selected={activeTab === "redirects"}
            $active={activeTab === "redirects"}
            onClick={() => setActiveTab("redirects")}
          >
            Link Forwarding ({redirects.length})
          </TabButton>
          <TabButton
            type="button"
            role="tab"
            aria-selected={activeTab === "crawlers"}
            $active={activeTab === "crawlers"}
            onClick={() => setActiveTab("crawlers")}
          >
            Advanced Crawlers
          </TabButton>
        </TabBar>

        <ModalBody>
          <ModalBodyContent>
            {activeTab === "branding" && (
              <>
                <Section>
                  <SectionTitle>Your Website Basics</SectionTitle>
                  <TwoColGrid>
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-site-seo-name">
                        Site Name
                      </FieldLabel>
                      <TextInput
                        id="eb-site-seo-name"
                        type="text"
                        placeholder="My Awesome Brand"
                        value={draft.seo.siteName}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            siteName: e.target.value,
                            seo: { ...prev.seo, siteName: e.target.value },
                          }))
                        }
                      />
                    </FieldGroup>
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-site-seo-url">
                        Website Address (URL)
                      </FieldLabel>
                      <TextInput
                        id="eb-site-seo-url"
                        type="url"
                        placeholder="https://mybrand.com"
                        value={draft.seo.siteUrl}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            siteUrl: e.target.value,
                            seo: { ...prev.seo, siteUrl: e.target.value },
                          }))
                        }
                      />
                    </FieldGroup>
                  </TwoColGrid>

                  <FieldGroup>
                    <FieldLabel htmlFor="eb-site-seo-template">
                      Brand Name after Page Title
                    </FieldLabel>
                    <TextInput
                      id="eb-site-seo-template"
                      type="text"
                      placeholder="%s | My Brand"
                      value={draft.seo.titleTemplate ?? ""}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          seo: {
                            ...prev.seo,
                            titleTemplate: e.target.value || undefined,
                          },
                        }))
                      }
                    />
                    <FieldHint>
                      Use %s where each page title goes (for example:
                      &ldquo;About | My Brand&rdquo;).
                    </FieldHint>
                  </FieldGroup>

                  <TwoColGrid>
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-site-seo-default-og">
                        Default Share Image
                      </FieldLabel>
                      <TextInput
                        id="eb-site-seo-default-og"
                        type="url"
                        placeholder="https://mybrand.com/share-image.jpg"
                        value={draft.seo.defaultOgImage ?? ""}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            seo: {
                              ...prev.seo,
                              defaultOgImage: e.target.value || undefined,
                            },
                          }))
                        }
                      />
                      <FieldHint>
                        Shown when someone shares a page without its own image.
                      </FieldHint>
                    </FieldGroup>
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-site-seo-favicon">
                        Favicon (Browser Tab Icon)
                      </FieldLabel>
                      <TextInput
                        id="eb-site-seo-favicon"
                        type="url"
                        placeholder="https://mybrand.com/favicon.ico"
                        value={draft.seo.faviconUrl ?? ""}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            seo: {
                              ...prev.seo,
                              faviconUrl: e.target.value || undefined,
                            },
                          }))
                        }
                      />
                      <FieldHint>
                        Small icon shown on browser tabs and Google results.
                      </FieldHint>
                    </FieldGroup>
                  </TwoColGrid>
                </Section>

                <Section>
                  <SectionTitle>Business &amp; Organization Info</SectionTitle>
                  <TwoColGrid>
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-site-org-name">
                        Business / Organization Name
                      </FieldLabel>
                      <TextInput
                        id="eb-site-org-name"
                        type="text"
                        placeholder="My Brand LLC"
                        value={draft.seo.organization?.name ?? ""}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            seo: {
                              ...prev.seo,
                              organization: {
                                ...prev.seo.organization,
                                name: e.target.value || undefined,
                              },
                            },
                          }))
                        }
                      />
                    </FieldGroup>
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-site-org-logo">
                        Logo Link
                      </FieldLabel>
                      <TextInput
                        id="eb-site-org-logo"
                        type="url"
                        placeholder="https://mybrand.com/logo.png"
                        value={draft.seo.organization?.logoUrl ?? ""}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            seo: {
                              ...prev.seo,
                              organization: {
                                ...prev.seo.organization,
                                logoUrl: e.target.value || undefined,
                              },
                            },
                          }))
                        }
                      />
                    </FieldGroup>
                  </TwoColGrid>

                  <TwoColGrid>
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-site-org-email">
                        Contact Email
                      </FieldLabel>
                      <TextInput
                        id="eb-site-org-email"
                        type="email"
                        placeholder="hello@mybrand.com"
                        value={draft.seo.organization?.contactEmail ?? ""}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            seo: {
                              ...prev.seo,
                              organization: {
                                ...prev.seo.organization,
                                contactEmail: e.target.value || undefined,
                              },
                            },
                          }))
                        }
                      />
                    </FieldGroup>
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-site-seo-twitter">
                        X / Twitter Handle
                      </FieldLabel>
                      <TextInput
                        id="eb-site-seo-twitter"
                        type="text"
                        placeholder="@mybrand"
                        value={draft.seo.twitterHandle ?? ""}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            seo: {
                              ...prev.seo,
                              twitterHandle: e.target.value || undefined,
                            },
                          }))
                        }
                      />
                    </FieldGroup>
                  </TwoColGrid>

                  <FieldGroup>
                    <FieldLabel htmlFor="eb-site-org-sameas">
                      Social Profile Links
                    </FieldLabel>
                    <TextArea
                      id="eb-site-org-sameas"
                      placeholder={
                        "https://instagram.com/mybrand\nhttps://linkedin.com/company/mybrand"
                      }
                      value={sameAsText}
                      onChange={(e) => setSameAsText(e.target.value)}
                    />
                    <FieldHint>One profile link per line.</FieldHint>
                  </FieldGroup>
                </Section>

                <Accordion>
                  <AccordionTrigger
                    type="button"
                    $open={verificationExpanded}
                    aria-expanded={verificationExpanded}
                    onClick={() => setVerificationExpanded((prev) => !prev)}
                  >
                    <span>Search Console Verification (Optional)</span>
                    <ChevronIcon open={verificationExpanded} />
                  </AccordionTrigger>
                  {verificationExpanded && (
                    <AccordionBody>
                      <FieldHint>
                        Paste your verification codes if Google Search Console
                        or Bing Webmaster Tools asks you to verify ownership.
                      </FieldHint>
                      <TwoColGrid>
                        <FieldGroup>
                          <FieldLabel htmlFor="eb-site-verify-google">
                            Google Verification Code
                          </FieldLabel>
                          <TextInput
                            id="eb-site-verify-google"
                            type="text"
                            value={draft.seo.verification?.google ?? ""}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                seo: {
                                  ...prev.seo,
                                  verification: {
                                    ...prev.seo.verification,
                                    google: e.target.value || undefined,
                                  },
                                },
                              }))
                            }
                          />
                        </FieldGroup>
                        <FieldGroup>
                          <FieldLabel htmlFor="eb-site-verify-bing">
                            Bing Verification Code
                          </FieldLabel>
                          <TextInput
                            id="eb-site-verify-bing"
                            type="text"
                            value={draft.seo.verification?.bing ?? ""}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                seo: {
                                  ...prev.seo,
                                  verification: {
                                    ...prev.seo.verification,
                                    bing: e.target.value || undefined,
                                  },
                                },
                              }))
                            }
                          />
                        </FieldGroup>
                      </TwoColGrid>
                    </AccordionBody>
                  )}
                </Accordion>
              </>
            )}

            {activeTab === "redirects" && (
              <>
                <InfoBanner>
                  <InfoIcon />
                  <span>
                    Moved a page? Forward old links automatically so visitors
                    never hit a 404.
                  </span>
                </InfoBanner>

                <Section>
                  <SectionTitle>Forward an Old Link</SectionTitle>
                  <RedirectForm onSubmit={handleAddRedirect}>
                    <FieldGroup>
                      <FieldLabel htmlFor="eb-redirect-from">
                        Old web link
                      </FieldLabel>
                      <TextInput
                        id="eb-redirect-from"
                        type="text"
                        placeholder="/old-page"
                        value={fromPath}
                        onChange={(e) => {
                          setFromPath(e.target.value);
                          if (redirectError) setRedirectError(null);
                        }}
                      />
                    </FieldGroup>

                    <FieldGroup>
                      <FieldLabel htmlFor="eb-redirect-to">
                        New web link
                      </FieldLabel>
                      <TextInput
                        id="eb-redirect-to"
                        type="text"
                        placeholder="/new-page"
                        value={toPath}
                        onChange={(e) => {
                          setToPath(e.target.value);
                          if (redirectError) setRedirectError(null);
                        }}
                      />
                    </FieldGroup>

                    <FieldGroup>
                      <FieldLabel htmlFor="eb-redirect-code">Type</FieldLabel>
                      <SelectInput
                        id="eb-redirect-code"
                        value={String(statusCode)}
                        onChange={(e) =>
                          setStatusCode(
                            Number(e.target.value) as RedirectStatusCode
                          )
                        }
                      >
                        <option value="301">Permanent (Recommended)</option>
                        <option value="302">Temporary</option>
                      </SelectInput>
                    </FieldGroup>

                    <PrimaryButton type="submit">Add forward</PrimaryButton>
                  </RedirectForm>

                  {redirectError && (
                    <ErrorBanner role="alert">{redirectError}</ErrorBanner>
                  )}
                </Section>

                <TableWrap>
                  {redirects.length === 0 ? (
                    <EmptyState>
                      No link forwards yet. Add one above whenever you rename or
                      move a page.
                    </EmptyState>
                  ) : (
                    <Table>
                      <thead>
                        <tr>
                          <th>Forwarding Rule</th>
                          <th>Type</th>
                          <th>Status</th>
                          <th style={{ width: 48 }} aria-label="Actions" />
                        </tr>
                      </thead>
                      <tbody>
                        {redirects.map((redirect) => (
                          <tr key={redirect.id}>
                            <td>
                              <RuleCell>
                                <MonoPath>{redirect.fromPath}</MonoPath>
                                <ArrowRightIcon />
                                <MonoPath>{redirect.toPath}</MonoPath>
                              </RuleCell>
                            </td>
                            <td>
                              <StatusBadge $code={redirect.statusCode}>
                                {getRedirectTypeLabel(redirect.statusCode)} (
                                {redirect.statusCode})
                              </StatusBadge>
                            </td>
                            <td>
                              <CheckboxRow>
                                <input
                                  type="checkbox"
                                  checked={redirect.enabled}
                                  aria-label={`Toggle redirect ${redirect.fromPath}`}
                                  onChange={() => onToggleRedirect?.(redirect)}
                                />
                                <span>
                                  {redirect.enabled ? "Active" : "Paused"}
                                </span>
                              </CheckboxRow>
                            </td>
                            <td>
                              <DeleteButton
                                type="button"
                                aria-label={`Delete redirect ${redirect.fromPath}`}
                                onClick={() => onDeleteRedirect?.(redirect.id)}
                              >
                                <TrashIcon />
                              </DeleteButton>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </TableWrap>
              </>
            )}

            {activeTab === "crawlers" && (
              <>
                <InfoBanner>
                  <InfoIcon />
                  <span>Most websites don&apos;t need to touch this.</span>
                </InfoBanner>

                <Section>
                  <SwitchRow htmlFor="eb-site-robots-allow-all">
                    <SwitchText>
                      <SwitchTitle>
                        Let Google and search engines explore my site
                      </SwitchTitle>
                      <SwitchDesc>
                        {allowAllCrawlers
                          ? "Search engines can discover and index your public pages."
                          : "Search engines are asked not to crawl your site."}
                      </SwitchDesc>
                    </SwitchText>
                    <HiddenSwitchInput
                      id="eb-site-robots-allow-all"
                      type="checkbox"
                      role="switch"
                      checked={allowAllCrawlers}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          seo: {
                            ...prev.seo,
                            robotsTxt: {
                              ...prev.seo.robotsTxt,
                              allowAll: e.target.checked,
                            },
                          },
                        }))
                      }
                    />
                    <SwitchTrack $checked={allowAllCrawlers} aria-hidden="true">
                      <SwitchThumb $checked={allowAllCrawlers} />
                    </SwitchTrack>
                  </SwitchRow>

                  <FieldGroup>
                    <FieldLabel htmlFor="eb-site-robots-disallow">
                      Blocked private paths
                    </FieldLabel>
                    <TextArea
                      id="eb-site-robots-disallow"
                      placeholder={"/studio\n/canvas\n/preview\n/api"}
                      value={disallowText}
                      onChange={(e) => setDisallowText(e.target.value)}
                    />
                    <FieldHint>One path per line.</FieldHint>
                    {robotsDraftPaths.length > 0 && (
                      <ChipRow>
                        {robotsDraftPaths.map((path) => (
                          <PathChip key={path}>{path}</PathChip>
                        ))}
                      </ChipRow>
                    )}
                  </FieldGroup>

                  <FieldGroup>
                    <FieldLabel htmlFor="eb-site-robots-custom">
                      Custom rules
                    </FieldLabel>
                    <TextArea
                      id="eb-site-robots-custom"
                      placeholder={"User-agent: GPTBot\nDisallow: /private"}
                      value={draft.seo.robotsTxt?.customRules ?? ""}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          seo: {
                            ...prev.seo,
                            robotsTxt: {
                              ...prev.seo.robotsTxt,
                              customRules: e.target.value || undefined,
                            },
                          },
                        }))
                      }
                    />
                  </FieldGroup>
                </Section>

                <FieldGroup>
                  <SectionTitle>
                    Live Crawler Rules Preview (robots.txt)
                  </SectionTitle>
                  <CodePreview data-testid="robots-preview">
                    {robotsPreview}
                  </CodePreview>
                </FieldGroup>
              </>
            )}
          </ModalBodyContent>
        </ModalBody>

        <ModalFooter>
          <SecondaryButton type="button" onClick={onClose}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="button" disabled={isSaving} onClick={handleSave}>
            {isSaving ? "Saving..." : "Save settings"}
          </PrimaryButton>
        </ModalFooter>
      </Dialog>
    </Overlay>
  );
};
