import { formatBRL } from "../lib/format";

export type MonthlyDatum = {
  label: string;
  value: number;
};

export function MonthlyBarChart({ data }: { data: MonthlyDatum[] }) {
  if (!data.length) {
    return (
      <div className="emptyState">
        <h3>Sem movimentação no período</h3>
        <p>Os gráficos financeiros serão preenchidos automaticamente conforme os relatórios de royalties forem lançados.</p>
      </div>
    );
  }

  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="chartBars" role="img" aria-label="Evolução mensal de royalties">
      {data.map((item) => {
        const pct = Math.max(6, Math.round((item.value / max) * 100));
        return (
          <div className="chartCol" key={item.label}>
            <span className="chartBarVal">{formatBRL(item.value)}</span>
            <div className="chartBarTrack">
              <div className="chartBarFill" style={{ height: `${pct}%` }} />
            </div>
            <span className="chartBarLabel">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}
