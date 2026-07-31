import { useState } from "react";
import { useParams } from "react-router-dom";
import {
  GitBranch, Bot, Database, RefreshCw,
  Key, User, Check, Eye, EyeOff, ExternalLink,
} from "lucide-react";

const TABS = [
  { id: "repository", label: "Repository",   icon: GitBranch },
  { id: "git",        label: "Git",           icon: GitBranch },
  { id: "llm",        label: "LLM",           icon: Bot },
  { id: "embeddings", label: "Embeddings",    icon: Database },
  { id: "regen",      label: "Regeneration",  icon: RefreshCw },
  { id: "apikeys",    label: "API Keys",      icon: Key },
];

export const SettingsPage = () => {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState("repository");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden p-8 gap-6">

      <div>
        <h1 className="text-white text-2xl font-semibold">Settings</h1>
        <p className="text-neutral-500 text-sm mt-1">
          Configure repository, AI providers, and generation behavior
        </p>
      </div>

      <div className="flex gap-6 flex-1 min-h-0 overflow-hidden">

        {/* ── Tab list ── */}
        <div className="w-44 flex-shrink-0 flex flex-col gap-0.5 pt-1">
          {TABS.map(({ id: tabId, label, icon: Icon }) => {
            const active = activeTab === tabId;
            return (
              <button
                key={tabId}
                onClick={() => setActiveTab(tabId)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors w-full text-left"
                style={{
                  background: active ? "rgba(139,92,246,0.12)" : "transparent",
                  color: active ? "#c4b5fd" : "#6c7086",
                }}
              >
                <Icon size={14} />
                {label}
              </button>
            );
          })}
        </div>

        {/* ── Tab content ── */}
        <div className="flex-1 overflow-auto min-w-0">
          <div className="max-w-2xl flex flex-col gap-5">

            {activeTab === "repository" && <RepositoryTab projectId={id!} />}
            {activeTab === "git" && <GitTab />}
            {activeTab === "llm" && <LlmTab />}
            {activeTab === "embeddings" && <EmbeddingsTab />}
            {activeTab === "regen" && <RegenerationTab />}
            {activeTab === "apikeys" && <ApiKeysTab />}

            {/* Save button */}
            <div className="flex justify-end pt-2">
              <button
                onClick={handleSave}
                className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-xl px-6 py-2.5 transition-colors"
              >
                {saved ? <Check size={14} /> : null}
                {saved ? "Saved!" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── Tab panels ────────────────────────────────────────────────────── */

const RepositoryTab = ({ projectId }: { projectId: string }) => (
  <SettingsCard title="Repository" description="Connection and sync settings">
    <Field label="Project ID">
      <input
        defaultValue={projectId}
        readOnly
        className="w-full bg-neutral-950 border border-white/[0.06] rounded-xl text-neutral-400 text-sm px-4 py-2.5 font-mono outline-none"
      />
    </Field>
    <Field label="Repository URL" hint="GitHub, GitLab, or Bitbucket URL">
      <input
        placeholder="https://github.com/username/repo"
        className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors placeholder:text-neutral-700"
      />
    </Field>
    <Field label="Default Branch">
      <input
        defaultValue="main"
        className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors"
      />
    </Field>
    <Field label="Ignored Paths" hint="Comma-separated, e.g. dist/, .next/, test/">
      <input
        defaultValue="node_modules/, dist/, build/, .next/"
        className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors"
      />
    </Field>
  </SettingsCard>
);

const GitTab = () => {
  const [webhookSecret, setWebhookSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);

  return (
    <>
      <SettingsCard title="Webhook" description="Auto-sync on push events">
        <Field label="Provider">
          <Select options={["GitHub", "GitLab", "Bitbucket"]} />
        </Field>
        <Field label="Webhook URL" hint="Paste this into your repository settings">
          <div className="flex gap-2">
            <input
              readOnly
              value={`${window.location.origin}/git/github`}
              className="flex-1 bg-neutral-950 border border-white/[0.06] rounded-xl text-neutral-400 text-sm px-4 py-2.5 font-mono outline-none"
            />
            <button
              onClick={() => navigator.clipboard.writeText(`${window.location.origin}/git/github`)}
              className="px-3 border border-white/[0.06] hover:border-white/20 text-neutral-500 hover:text-neutral-300 rounded-xl transition-colors text-xs"
            >
              Copy
            </button>
          </div>
        </Field>
        <Field label="Webhook Secret">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <input
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value)}
                type={showSecret ? "text" : "password"}
                placeholder="Generated when linking repository"
                className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors placeholder:text-neutral-700 pr-10"
              />
              <button
                onClick={() => setShowSecret((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-neutral-300"
              >
                {showSecret ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>
        </Field>
        <Field label="Tracked Branch">
          <input
            defaultValue="main"
            className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors"
          />
        </Field>
      </SettingsCard>

      <SettingsCard title="GitHub Token" description="For private repositories and PR analysis">
        <Field label="Personal Access Token" hint="Needs repo read permissions">
          <SecretField placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" />
        </Field>
        <div className="flex items-center gap-1.5 text-neutral-600 text-xs mt-1">
          <ExternalLink size={11} />
          <a
            href="https://github.com/settings/tokens"
            target="_blank"
            rel="noreferrer"
            className="hover:text-neutral-300 transition-colors"
          >
            Generate token on GitHub
          </a>
        </div>
      </SettingsCard>
    </>
  );
};

const LlmTab = () => (
  <>
    <SettingsCard title="AI Provider" description="Model used for documentation generation">
      <Field label="Provider">
        <Select options={["Claude (Anthropic)", "OpenAI GPT-4o", "OpenRouter", "Custom"]} />
      </Field>
      <Field label="Model">
        <Select options={[
          "claude-sonnet-4-6",
          "claude-opus-4-6",
          "gpt-4o",
          "gpt-4o-mini",
          "nvidia/nemotron-ultra-253b:free",
        ]} />
      </Field>
      <Field label="API Key">
        <SecretField placeholder="sk-... or sk-ant-..." />
      </Field>
      <Field label="Base URL" hint="Leave empty to use default provider URL">
        <input
          placeholder="https://openrouter.ai/api/v1"
          className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors placeholder:text-neutral-700"
        />
      </Field>
    </SettingsCard>

    <SettingsCard title="Generation Parameters" description="Controls token usage per call">
      <Field label="Max Tokens per Call">
        <input
          type="number"
          defaultValue={1024}
          className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors"
        />
      </Field>
      <Field label="Concurrency" hint="Parallel AI calls (lower = cheaper, higher = faster)">
        <input
          type="number"
          defaultValue={3}
          min={1}
          max={10}
          className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors"
        />
      </Field>
    </SettingsCard>
  </>
);

const EmbeddingsTab = () => (
  <>
    <SettingsCard title="Vector Store" description="Used for semantic search and RAG">
      <Field label="Provider">
        <Select options={["Qdrant (local)", "Qdrant Cloud", "Pinecone"]} />
      </Field>
      <Field label="Qdrant URL">
        <input
          defaultValue="http://localhost:6333"
          className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors"
        />
      </Field>
    </SettingsCard>

    <SettingsCard title="Embedding Model" description="Model used to create semantic vectors">
      <Field label="Provider">
        <Select options={["OpenAI", "Cohere", "Local (sentence-transformers)"]} />
      </Field>
      <Field label="Model">
        <Select options={["text-embedding-3-small", "text-embedding-3-large", "text-embedding-ada-002"]} />
      </Field>
      <Field label="API Key">
        <SecretField placeholder="sk-..." />
      </Field>
    </SettingsCard>
  </>
);

const RegenerationTab = () => (
  <>
    <SettingsCard title="Incremental Regeneration" description="What to regenerate on code change">
      <Toggle label="Auto-regenerate on Git push" defaultChecked />
      <Toggle label="Regenerate function docs" defaultChecked />
      <Toggle label="Regenerate file docs" defaultChecked />
      <Toggle label="Regenerate feature docs" defaultChecked />
      <Toggle label="Regenerate architecture docs" defaultChecked />
      <Toggle label="Rebuild search index" defaultChecked />
      <Toggle label="Rebuild vector index" defaultChecked />
    </SettingsCard>

    <SettingsCard title="Queue Settings" description="BullMQ worker configuration">
      <Field label="Worker Concurrency" hint="Max parallel generation jobs">
        <input
          type="number"
          defaultValue={3}
          min={1}
          max={20}
          className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors"
        />
      </Field>
      <Field label="Job Retry Attempts">
        <input
          type="number"
          defaultValue={5}
          min={1}
          max={10}
          className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors"
        />
      </Field>
      <Field label="Redis URL">
        <input
          defaultValue="redis://localhost:6379"
          className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors"
        />
      </Field>
    </SettingsCard>
  </>
);

const ApiKeysTab = () => (
  <SettingsCard title="API Keys" description="Keys for external integrations">
    <Field label="Anthropic API Key">
      <SecretField placeholder="sk-ant-..." />
    </Field>
    <Field label="OpenAI API Key">
      <SecretField placeholder="sk-..." />
    </Field>
    <Field label="OpenRouter API Key">
      <SecretField placeholder="sk-or-..." />
    </Field>
    <Field label="GitHub Token">
      <SecretField placeholder="ghp_..." />
    </Field>
    <div className="mt-4 bg-neutral-950 border border-white/[0.04] rounded-xl p-4">
      <p className="text-neutral-600 text-xs leading-5">
        API keys are stored in your <code className="text-neutral-400">.env</code> file and are never
        transmitted outside your server. This UI is a convenience interface only.
      </p>
    </div>
  </SettingsCard>
);

/* ── Shared sub-components ────────────────────────────────────────── */

const SettingsCard = ({
  title, description, children,
}: { title: string; description: string; children: React.ReactNode }) => (
  <div className="bg-neutral-900 border border-white/[0.06] rounded-2xl p-6 flex flex-col gap-5">
    <div className="border-b border-white/[0.06] pb-4">
      <h2 className="text-white text-sm font-semibold">{title}</h2>
      <p className="text-neutral-500 text-xs mt-0.5">{description}</p>
    </div>
    {children}
  </div>
);

const Field = ({
  label, hint, children,
}: { label: string; hint?: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-1.5">
    <div className="flex items-center justify-between">
      <label className="text-neutral-300 text-[13px] font-medium">{label}</label>
      {hint && <span className="text-neutral-600 text-[11px]">{hint}</span>}
    </div>
    {children}
  </div>
);

const Select = ({ options }: { options: string[] }) => (
  <select className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 outline-none transition-colors appearance-none cursor-pointer">
    {options.map((o) => (
      <option key={o} value={o.toLowerCase().replace(/\s/g, "-")}>
        {o}
      </option>
    ))}
  </select>
);

const SecretField = ({ placeholder }: { placeholder: string }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        placeholder={placeholder}
        className="w-full bg-neutral-950 border border-white/[0.06] focus:border-purple-500/50 rounded-xl text-white text-sm px-4 py-2.5 pr-10 outline-none transition-colors placeholder:text-neutral-700"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-600 hover:text-neutral-300 transition-colors"
      >
        {show ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
    </div>
  );
};

const Toggle = ({
  label, defaultChecked,
}: { label: string; defaultChecked?: boolean }) => {
  const [enabled, setEnabled] = useState(defaultChecked ?? false);
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-neutral-300 text-[13px]">{label}</span>
      <button
        onClick={() => setEnabled((e) => !e)}
        className="relative w-10 h-5 rounded-full transition-colors flex-shrink-0"
        style={{ background: enabled ? "#7c3aed" : "#313244" }}
      >
        <div
          className="absolute top-0.5 size-4 bg-white rounded-full shadow transition-transform"
          style={{ transform: enabled ? "translateX(22px)" : "translateX(2px)" }}
        />
      </button>
    </div>
  );
};