import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { fmtMoeda } from '../../api.js';

export default function GraficosDashboard({ fluxo, pieData, barData }) {
  return (
    <>
      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginBottom: 12, color: 'var(--primaria-escura)' }}>Fluxo de caixa previsto</h3>
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer>
            <LineChart data={fluxo}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="mes" />
              <YAxis tickFormatter={(v) => `R$ ${Number(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v) => fmtMoeda(v)} />
              <Legend />
              <Line type="monotone" dataKey="aPagar" name="A pagar" stroke="#ef4444" strokeWidth={3} />
              <Line type="monotone" dataKey="aReceber" name="A receber" stroke="#22c55e" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid-cards" style={{ marginTop: 16 }}>
        <div className="card">
          <h3 style={{ marginBottom: 12, color: 'var(--primaria-escura)' }}>Obras por status</h3>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={2}>
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => `${v} obras`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12, color: 'var(--primaria-escura)' }}>Avanço físico × orçamento consumido</h3>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={barData} layout="vertical" margin={{ left: 12 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={(v) => `${v}%`} />
                <YAxis type="category" dataKey="name" width={90} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Legend />
                <Bar dataKey="percentualFisico" name="Avanço físico" fill="#2563eb" radius={[0, 4, 4, 0]} />
                <Bar dataKey="percentualFinanceiro" name="Orçamento consumido (pago)" fill="#f59e0b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  );
}
