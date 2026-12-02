"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Image as ImageIcon,
  Music,
  Plus,
  Send,
  Save,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import { createLabelRelease } from "../../../actions/releases";
import { roleLabel } from "../../../lib/format";

export type RosterOption = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type LabelDefaults = {
  labelName: string;
  legalName: string;
  cnpj: string;
  defaultPLine: string;
  defaultCLine: string;
  defaultTerritories: string;
  defaultLanguage: string;
};

type SplitRow = {
  key: string;
  userId: string;
  name: string;
  role: string;
  royaltyShare: number;
  email: string;
};

type TrackRow = {
  key: string;
  title: string;
  versionTitle: string;
  isrc: string;
  explicitContent: boolean;
  fileName: string | null;
};

const GENRES = [
  "Sertanejo",
  "Funk",
  "Trap / Rap",
  "Pagode",
  "Forró / Piseiro",
  "Pop",
  "Gospel",
  "MPB",
  "Eletrônica",
  "Rock",
];

const PLATFORMS = [
  { id: "SPOTIFY", label: "Spotify" },
  { id: "APPLE_MUSIC", label: "Apple Music" },
  { id: "YOUTUBE_MUSIC", label: "YouTube Music" },
  { id: "DEEZER", label: "Deezer" },
  { id: "TIKTOK", label: "TikTok" },
  { id: "AMAZON_MUSIC", label: "Amazon Music" },
  { id: "INSTAGRAM", label: "Instagram / Facebook" },
];

export function ReleaseWizard({
  roster,
  defaults,
}: {
  roster: RosterOption[];
  defaults: LabelDefaults;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Passo 1
  const [title, setTitle] = useState("");
  const [primaryArtistId, setPrimaryArtistId] = useState(
    roster.find((r) => r.role === "ARTIST")?.id || ""
  );
  const [customArtistName, setCustomArtistName] = useState("");
  const [genre, setGenre] = useState("Sertanejo");
  const [releaseType, setReleaseType] = useState("SINGLE");
  const [releaseDate, setReleaseDate] = useState("");
  const [masterName, setMasterName] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverName, setCoverName] = useState<string | null>(null);

  // Tracklist para EP / Álbum
  const [tracks, setTracks] = useState<TrackRow[]>([
    { key: "t-1", title: "", versionTitle: "", isrc: "", explicitContent: false, fileName: null },
    { key: "t-2", title: "", versionTitle: "", isrc: "", explicitContent: false, fileName: null },
  ]);

  function addTrackRow() {
    setTracks((prev) => [
      ...prev,
      {
        key: `t-${Date.now()}-${prev.length + 1}`,
        title: "",
        versionTitle: "",
        isrc: "",
        explicitContent: false,
        fileName: null,
      },
    ]);
  }

  function updateTrack(key: string, patch: Partial<TrackRow>) {
    setTracks((prev) => prev.map((t) => (t.key === key ? { ...t, ...patch } : t)));
  }

  function removeTrack(key: string) {
    setTracks((prev) => (prev.length > 1 ? prev.filter((t) => t.key !== key) : prev));
  }

  // Passo 2 (Splits)
  const initialArtist = roster.find((r) => r.role === "ARTIST");
  const [splits, setSplits] = useState<SplitRow[]>(() => {
    const rows: SplitRow[] = [];
    if (initialArtist) {
      rows.push({
        key: "init-artist",
        userId: initialArtist.id,
        name: initialArtist.name,
        role: "ARTIST",
        royaltyShare: 50,
        email: initialArtist.email,
      });
    }
    rows.push({
      key: "init-label",
      userId: "",
      name: defaults.labelName,
      role: "LABEL",
      royaltyShare: initialArtist ? 50 : 100,
      email: "",
    });
    return rows;
  });

  // Liberação opcional
  const [clearanceBeneficiaryId, setClearanceBeneficiaryId] = useState("");
  const [clearanceAmount, setClearanceAmount] = useState("");
  const [clearanceType, setClearanceType] = useState("COMPOSICAO");

  // Passo 3 (Modo de envio)
  const [submitMode, setSubmitMode] = useState<"draft" | "dispatch">("dispatch");

  const totalShare = splits.reduce((acc, s) => acc + (Number(s.royaltyShare) || 0), 0);
  const selectedArtistObj = roster.find((r) => r.id === primaryArtistId);
  const displayArtistName = selectedArtistObj?.name || customArtistName || "Não definido";

  function addRosterSplit(memberId: string) {
    if (!memberId) return;
    const member = roster.find((r) => r.id === memberId);
    if (!member) return;
    if (splits.some((s) => s.userId === member.id)) return;
    setSplits((prev) => [
      ...prev,
      {
        key: `${member.id}-${Date.now()}`,
        userId: member.id,
        name: member.name,
        role: member.role,
        royaltyShare: Math.max(0, 100 - totalShare),
        email: member.email,
      },
    ]);
  }

  function updateSplitShare(key: string, share: number) {
    setSplits((prev) =>
      prev.map((row) => (row.key === key ? { ...row, royaltyShare: share } : row))
    );
  }

  function removeSplit(key: string) {
    setSplits((prev) => prev.filter((row) => row.key !== key));
  }

  function handleCoverChange(file: File | undefined) {
    if (!file) return;
    setCoverName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setCoverPreview(reader.result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <form
      action={createLabelRelease}
      onSubmit={() => setSubmitting(true)}
    >
      {/* Hidden fields para o Server Action */}
      <input type="hidden" name="splitsJson" value={JSON.stringify(splits)} />
      <input type="hidden" name="tracksJson" value={JSON.stringify(tracks)} />
      <input type="hidden" name="submitMode" value={submitMode} />

      {/* Stepper */}
      <div className="wizardSteps">
        <button
          type="button"
          className={`wizardStep ${step === 1 ? "wizardStepActive" : step > 1 ? "wizardStepDone" : ""}`}
          onClick={() => setStep(1)}
        >
          <span className="wizardStepNum">{step > 1 ? <Check size={14} /> : "1"}</span>
          <span>
            <strong style={{ display: "block", fontSize: 13.5 }}>Música &amp; Arquivos</strong>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Título, artista, master e capa</span>
          </span>
        </button>

        <button
          type="button"
          className={`wizardStep ${step === 2 ? "wizardStepActive" : step > 2 ? "wizardStepDone" : ""}`}
          onClick={() => setStep(2)}
        >
          <span className="wizardStepNum">{step > 2 ? <Check size={14} /> : "2"}</span>
          <span>
            <strong style={{ display: "block", fontSize: 13.5 }}>Splits &amp; Liberação</strong>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Divisão % e acordo de obra</span>
          </span>
        </button>

        <button
          type="button"
          className={`wizardStep ${step === 3 ? "wizardStepActive" : ""}`}
          onClick={() => setStep(3)}
        >
          <span className="wizardStepNum">3</span>
          <span>
            <strong style={{ display: "block", fontSize: 13.5 }}>Conferir &amp; Publicar</strong>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Revisão e disparo direto</span>
          </span>
        </button>
      </div>

      {/* PASSO 1 */}
      <div style={{ display: step === 1 ? "block" : "none" }}>
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>1. Dados essenciais do lançamento</h2>
              <p>Selo, CNPJ, Linha P/C e territórios já são preenchidos automaticamente pela Tunix.</p>
            </div>
          </div>
          <div className="panelBody formStack">
            <div className="formGrid">
              <div className="field">
                <label htmlFor="title">Título da música / lançamento *</label>
                <input
                  id="title"
                  name="title"
                  placeholder="Ex: Noite em Goiânia (Ao Vivo)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="primaryArtistId">Artista principal (Elenco) *</label>
                <select
                  id="primaryArtistId"
                  name="primaryArtistId"
                  value={primaryArtistId}
                  onChange={(e) => setPrimaryArtistId(e.target.value)}
                >
                  <option value="">Outro artista (digitar nome)</option>
                  {roster.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({roleLabel(m.role)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {!primaryArtistId ? (
              <div className="field">
                <label htmlFor="artistName">Nome artístico *</label>
                <input
                  id="artistName"
                  name="artistName"
                  placeholder="Nome artístico do lançamento"
                  value={customArtistName}
                  onChange={(e) => setCustomArtistName(e.target.value)}
                  required={!primaryArtistId}
                />
              </div>
            ) : null}

            <div className="formGrid3">
              <div className="field">
                <label htmlFor="genre">Gênero musical</label>
                <select
                  id="genre"
                  name="genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                >
                  {GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="releaseType">Formato</label>
                <select
                  id="releaseType"
                  name="releaseType"
                  value={releaseType}
                  onChange={(e) => setReleaseType(e.target.value)}
                >
                  <option value="SINGLE">Single</option>
                  <option value="EP">EP</option>
                  <option value="ALBUM">Álbum</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="releaseDate">Data de lançamento</label>
                <input
                  id="releaseDate"
                  name="releaseDate"
                  type="date"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                />
              </div>
            </div>

            {releaseType === "SINGLE" ? (
              <div className="formGrid" style={{ marginTop: 6 }}>
                <div className="dropzone">
                  <input
                    type="file"
                    name="masterFile"
                    accept="audio/wav,audio/x-wav,audio/flac,audio/mpeg,audio/mp3"
                    onChange={(e) => setMasterName(e.target.files?.[0]?.name || null)}
                  />
                  <Music size={26} style={{ color: "var(--brand)", marginBottom: 8 }} />
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                    {masterName ? masterName : "Arraste ou clique para enviar o Áudio Master"}
                  </div>
                  <div className="fieldHint" style={{ marginTop: 4 }}>
                    WAV, FLAC ou MP3 (até 200 MB)
                  </div>
                </div>

                <div className="dropzone">
                  <input
                    type="file"
                    name="coverFile"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleCoverChange(e.target.files?.[0])}
                  />
                  {coverPreview ? (
                    <img
                      src={coverPreview}
                      alt="Preview da capa"
                      style={{
                        width: 68,
                        height: 68,
                        objectFit: "cover",
                        borderRadius: 10,
                        marginBottom: 8,
                      }}
                    />
                  ) : (
                    <ImageIcon size={26} style={{ color: "var(--gold)", marginBottom: 8 }} />
                  )}
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                    {coverName ? coverName : "Arraste ou clique para enviar a Capa"}
                  </div>
                  <div className="fieldHint" style={{ marginTop: 4 }}>
                    JPG ou PNG quadrado (recomendado 3000×3000 px)
                  </div>
                </div>
              </div>
            ) : (
              <div className="formStack" style={{ marginTop: 6 }}>
                {/* Capa única do EP / Álbum */}
                <div className="dropzone">
                  <input
                    type="file"
                    name="coverFile"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleCoverChange(e.target.files?.[0])}
                  />
                  {coverPreview ? (
                    <img
                      src={coverPreview}
                      alt="Preview da capa"
                      style={{
                        width: 68,
                        height: 68,
                        objectFit: "cover",
                        borderRadius: 10,
                        marginBottom: 8,
                      }}
                    />
                  ) : (
                    <ImageIcon size={26} style={{ color: "var(--gold)", marginBottom: 8 }} />
                  )}
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                    {coverName ? coverName : `Capa Oficial do ${releaseType === "EP" ? "EP" : "Álbum"}`}
                  </div>
                  <div className="fieldHint" style={{ marginTop: 4 }}>
                    JPG ou PNG quadrado (recomendado 3000×3000 px)
                  </div>
                </div>

                {/* Tracklist Multi-Faixa */}
                <div
                  style={{
                    padding: 18,
                    borderRadius: 12,
                    background: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 14,
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div>
                      <strong style={{ display: "block", fontSize: 14 }}>
                        Faixas do {releaseType === "EP" ? "EP" : "Álbum"} ({tracks.length} faixa{tracks.length > 1 ? "s" : ""})
                      </strong>
                      <span className="fieldHint">
                        Adicione todas as músicas na ordem exata do lançamento com o áudio Master de cada faixa.
                      </span>
                    </div>
                    <button type="button" className="btn btnSecondary btnSm" onClick={addTrackRow}>
                      <Plus size={14} />
                      Adicionar Faixa
                    </button>
                  </div>

                  <div className="formStack" style={{ gap: 12 }}>
                    {tracks.map((tr, index) => (
                      <div
                        key={tr.key}
                        style={{
                          padding: 14,
                          borderRadius: 10,
                          background: "var(--bg-surface)",
                          border: "1px solid var(--border-subtle)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 10,
                          }}
                        >
                          <span className="badge badgeBrand">Faixa {index + 1}</span>
                          {tracks.length > 1 ? (
                            <button
                              type="button"
                              className="btn btnGhost btnSm"
                              onClick={() => removeTrack(tr.key)}
                            >
                              <Trash2 size={13} />
                              Remover
                            </button>
                          ) : null}
                        </div>

                        <div className="formGrid3" style={{ marginBottom: 10 }}>
                          <div className="field">
                            <label>Título da faixa {index + 1} *</label>
                            <input
                              placeholder={`Ex: Música ${index + 1}`}
                              value={tr.title}
                              onChange={(e) => updateTrack(tr.key, { title: e.target.value })}
                              required
                            />
                          </div>
                          <div className="field">
                            <label>Versão (opcional)</label>
                            <input
                              placeholder="Ao Vivo, Acústico..."
                              value={tr.versionTitle}
                              onChange={(e) => updateTrack(tr.key, { versionTitle: e.target.value })}
                            />
                          </div>
                          <div className="field">
                            <label>ISRC (vazio = automático)</label>
                            <input
                              placeholder="Automático"
                              value={tr.isrc}
                              onChange={(e) => updateTrack(tr.key, { isrc: e.target.value })}
                            />
                          </div>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 12,
                            flexWrap: "wrap",
                          }}
                        >
                          <div className="field" style={{ flex: 1, minWidth: 220 }}>
                            <label>Áudio Master da Faixa {index + 1} (WAV / FLAC / MP3)</label>
                            <input
                              type="file"
                              name={`trackFile_${index}`}
                              accept="audio/wav,audio/x-wav,audio/flac,audio/mpeg,audio/mp3"
                              onChange={(e) =>
                                updateTrack(tr.key, {
                                  fileName: e.target.files?.[0]?.name || null,
                                })
                              }
                            />
                          </div>
                          <label
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              fontSize: 12.5,
                              cursor: "pointer",
                              marginTop: 18,
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={tr.explicitContent}
                              onChange={(e) =>
                                updateTrack(tr.key, { explicitContent: e.target.checked })
                              }
                            />
                            <span>Explícito</span>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
              <button
                type="button"
                className="btn btnPrimary"
                onClick={() => setStep(2)}
                disabled={!title.trim()}
              >
                Continuar para Splits
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* PASSO 2 */}
      <div style={{ display: step === 2 ? "block" : "none" }}>
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>2. Divisão de Royalties (Splits)</h2>
              <p>Vincule artistas e compositores do elenco para que os extratos caiam automaticamente no portal de cada um.</p>
            </div>
            <span
              className={`badge ${totalShare === 100 ? "badgeSuccess" : "badgeWarning"} tabular`}
            >
              Total: {totalShare}%
            </span>
          </div>
          <div className="panelBody formStack">
            <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
              <div className="field" style={{ flex: 1, minWidth: 220 }}>
                <label htmlFor="addSplitSelect">Adicionar artista ou compositor do elenco</label>
                <select
                  id="addSplitSelect"
                  defaultValue=""
                  onChange={(e) => {
                    addRosterSplit(e.target.value);
                    e.target.value = "";
                  }}
                >
                  <option value="">Selecione para adicionar ao split...</option>
                  {roster.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {roleLabel(m.role)}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="btn btnSecondary"
                onClick={() =>
                  setSplits((prev) => [
                    ...prev,
                    {
                      key: `custom-${Date.now()}`,
                      userId: "",
                      name: defaults.labelName,
                      role: "LABEL",
                      royaltyShare: Math.max(0, 100 - totalShare),
                      email: "",
                    },
                  ])
                }
              >
                <Plus size={14} />
                Parte da Gravadora
              </button>
            </div>

            <div className="tableWrap">
              <table className="dataTable">
                <thead>
                  <tr>
                    <th>Titular</th>
                    <th>Papel</th>
                    <th style={{ width: 140 }}>Percentual (%)</th>
                    <th className="textRight" style={{ width: 60 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {splits.map((row) => (
                    <tr key={row.key}>
                      <td>
                        <span className="cellPrimary">{row.name}</span>
                        <span className="cellSub">
                          {row.userId ? "Vinculado ao Portal do Titular" : "Retenção interna do selo"}
                        </span>
                      </td>
                      <td>
                        <span className="badge badgeNeutral">{roleLabel(row.role)}</span>
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={0.5}
                          value={row.royaltyShare}
                          onChange={(e) => updateSplitShare(row.key, Number(e.target.value))}
                          style={{
                            width: 100,
                            background: "var(--bg-input)",
                            border: "1px solid var(--border-default)",
                            borderRadius: 8,
                            padding: "6px 10px",
                          }}
                        />
                      </td>
                      <td className="textRight">
                        <button
                          type="button"
                          className="btn btnGhost btnSm"
                          onClick={() => removeSplit(row.key)}
                          title="Remover"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <div className="splitBar">
                <div
                  className="splitBarFill"
                  style={{
                    width: `${Math.min(totalShare, 100)}%`,
                    background:
                      totalShare === 100
                        ? "var(--success)"
                        : totalShare > 100
                          ? "var(--danger)"
                          : "var(--warning)",
                  }}
                />
              </div>
              <span className="fieldHint">
                {totalShare === 100
                  ? "Divisão fechada em 100% com sucesso."
                  : `Ajuste os percentuais para totalizar 100% (atual: ${totalShare}%).`}
              </span>
            </div>

            {/* Valor de Liberação Opcional */}
            <div
              style={{
                marginTop: 12,
                padding: 16,
                borderRadius: 10,
                background: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <strong style={{ display: "block", fontSize: 13.5, marginBottom: 4 }}>
                Valor de Liberação combinado (opcional)
              </strong>
              <span className="fieldHint" style={{ display: "block", marginBottom: 14 }}>
                Se houve valor combinado com compositor ou artista para liberar esta música, já lance aqui para aparecer no portal dele.
              </span>
              <div className="formGrid3">
                <div className="field">
                  <label htmlFor="clearanceBeneficiaryId">Titular beneficiado</label>
                  <select
                    id="clearanceBeneficiaryId"
                    name="clearanceBeneficiaryId"
                    value={clearanceBeneficiaryId}
                    onChange={(e) => setClearanceBeneficiaryId(e.target.value)}
                  >
                    <option value="">Não registrar agora</option>
                    {roster.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({roleLabel(m.role)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="clearanceType">Tipo de liberação</label>
                  <select
                    id="clearanceType"
                    name="clearanceType"
                    value={clearanceType}
                    onChange={(e) => setClearanceType(e.target.value)}
                  >
                    <option value="COMPOSICAO">Liberação de Composição</option>
                    <option value="FONOGRAMA">Liberação de Fonograma</option>
                    <option value="ADIANTAMENTO">Adiantamento / Luvas</option>
                    <option value="PARTICIPACAO">Participação / Feat</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="clearanceAmount">Valor acordado (R$)</label>
                  <input
                    id="clearanceAmount"
                    name="clearanceAmount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Ex: 3500.00"
                    value={clearanceAmount}
                    onChange={(e) => setClearanceAmount(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
              <button type="button" className="btn btnSecondary" onClick={() => setStep(1)}>
                Voltar
              </button>
              <button type="button" className="btn btnPrimary" onClick={() => setStep(3)}>
                Revisar &amp; Publicar
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* PASSO 3 */}
      <div style={{ display: step === 3 ? "block" : "none" }}>
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>3. Conferência final &amp; Distribuição Global</h2>
              <p>Revise o resumo abaixo. Os metadados corporativos da Tunix já estão aplicados automaticamente.</p>
            </div>
          </div>
          <div className="panelBody formStack">
            <div className="formGrid">
              <div>
                <span className="cellSub">Obra / Artista</span>
                <span className="cellPrimary" style={{ fontSize: 16 }}>
                  {title || "Sem título"} — {displayArtistName}
                </span>
              </div>
              <div>
                <span className="cellSub">Formato / Gênero / Data</span>
                <span className="cellPrimary">
                  {releaseType} • {genre} • {releaseDate || "Lançamento imediato"}
                </span>
              </div>
              <div>
                <span className="cellSub">Selo &amp; Titularidade Automática</span>
                <span className="cellPrimary">
                  {defaults.labelName} ({defaults.cnpj || "CNPJ em Configurações"})
                </span>
              </div>
              <div>
                <span className="cellSub">Arquivos &amp; Splits</span>
                <span className="cellPrimary">
                  Master: {masterName ? "OK" : "Pendente"} • Capa: {coverName ? "OK" : "Pendente"} • Splits: {totalShare}%
                </span>
              </div>
            </div>

            <div>
              <button
                type="button"
                className="advancedToggle"
                onClick={() => setShowAdvanced((v) => !v)}
              >
                <SlidersHorizontal size={14} />
                <span>Ajustes avançados (ISRC, UPC, Linha P/C, Plataformas)</span>
                <ChevronDown
                  size={14}
                  style={{
                    transform: showAdvanced ? "rotate(180deg)" : "none",
                    transition: "transform 0.15s ease",
                  }}
                />
              </button>

              {showAdvanced ? (
                <div
                  className="formStack"
                  style={{
                    marginTop: 12,
                    padding: 18,
                    borderRadius: 10,
                    background: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div className="formGrid3">
                    <div className="field">
                      <label htmlFor="isrc">ISRC (vazio = automático)</label>
                      <input id="isrc" name="isrc" placeholder="Atribuição automática" />
                    </div>
                    <div className="field">
                      <label htmlFor="upc">UPC (vazio = automático)</label>
                      <input id="upc" name="upc" placeholder="Atribuição automática" />
                    </div>
                    <div className="field">
                      <label htmlFor="versionTitle">Versão da faixa</label>
                      <input id="versionTitle" name="versionTitle" placeholder="Ao Vivo, Remix..." />
                    </div>
                  </div>
                  <div className="formGrid">
                    <div className="field">
                      <label htmlFor="pLine">Linha P</label>
                      <input id="pLine" name="pLine" defaultValue={defaults.defaultPLine} />
                    </div>
                    <div className="field">
                      <label htmlFor="cLine">Linha C</label>
                      <input id="cLine" name="cLine" defaultValue={defaults.defaultCLine} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Plataformas de destino</label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
                      {PLATFORMS.map((p) => (
                        <label
                          key={p.id}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 12.5,
                            color: "var(--text-secondary)",
                            cursor: "pointer",
                          }}
                        >
                          <input type="checkbox" name="platforms" value={p.id} defaultChecked />
                          <span>{p.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                paddingTop: 16,
                borderTop: "1px solid var(--border-subtle)",
              }}
            >
              <button type="button" className="btn btnSecondary" onClick={() => setStep(2)}>
                Voltar
              </button>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="submit"
                  className="btn btnSecondary"
                  disabled={submitting}
                  onClick={() => setSubmitMode("draft")}
                >
                  <Save size={15} />
                  Salvar Rascunho
                </button>
                <button
                  type="submit"
                  className="btn btnPrimary"
                  disabled={submitting}
                  onClick={() => setSubmitMode("dispatch")}
                >
                  <Send size={15} />
                  {submitting ? "Processando..." : "Enviar para Distribuição"}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </form>
  );
}
