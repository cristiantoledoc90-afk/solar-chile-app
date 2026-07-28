import { useMemo, useState } from 'react'
import './App.css'

interface Region {
  name: string
  peakSunHours: number
}

const REGIONS: Region[] = [
  { name: 'Norte Grande (Antofagasta, Iquique)', peakSunHours: 6.5 },
  { name: 'Norte Chico (La Serena, Copiapó)', peakSunHours: 6.0 },
  { name: 'Centro (Santiago, Valparaíso)', peakSunHours: 5.0 },
  { name: 'Sur (Concepción, Temuco)', peakSunHours: 4.0 },
  { name: 'Austral (Puerto Montt, Punta Arenas)', peakSunHours: 3.0 },
]

const PRICE_PER_KWH_CLP = 150
const PERFORMANCE_RATIO = 0.8
const SYSTEM_COST_PER_KW_CLP = 900_000
const GRID_OFFSET_RATIO = 0.9

function formatCLP(value: number): string {
  return value.toLocaleString('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  })
}

function App() {
  const [monthlyBill, setMonthlyBill] = useState(60000)
  const [regionIndex, setRegionIndex] = useState(2)

  const region = REGIONS[regionIndex]

  const results = useMemo(() => {
    const monthlyKwh = monthlyBill / PRICE_PER_KWH_CLP
    const systemSizeKw =
      monthlyKwh / (region.peakSunHours * 30 * PERFORMANCE_RATIO)
    const systemCostClp = systemSizeKw * SYSTEM_COST_PER_KW_CLP
    const annualSavingsClp = monthlyBill * 12 * GRID_OFFSET_RATIO
    const paybackYears = systemCostClp / annualSavingsClp

    return { systemSizeKw, systemCostClp, annualSavingsClp, paybackYears }
  }, [monthlyBill, region])

  return (
    <div className="page">
      <header>
        <h1>☀️ Calculadora Solar Chile</h1>
        <p>Estima el tamaño, costo y ahorro de un sistema solar para tu hogar.</p>
      </header>

      <main className="card">
        <label className="field">
          <span>Cuenta de luz mensual promedio</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={monthlyBill}
            onChange={(e) => setMonthlyBill(Number(e.target.value))}
          />
        </label>

        <label className="field">
          <span>Región</span>
          <select
            value={regionIndex}
            onChange={(e) => setRegionIndex(Number(e.target.value))}
          >
            {REGIONS.map((r, i) => (
              <option key={r.name} value={i}>
                {r.name}
              </option>
            ))}
          </select>
        </label>

        <div className="results">
          <div className="result">
            <span>Tamaño de sistema estimado</span>
            <strong>{results.systemSizeKw.toFixed(1)} kW</strong>
          </div>
          <div className="result">
            <span>Costo estimado de instalación</span>
            <strong>{formatCLP(results.systemCostClp)}</strong>
          </div>
          <div className="result">
            <span>Ahorro anual estimado</span>
            <strong>{formatCLP(results.annualSavingsClp)}</strong>
          </div>
          <div className="result">
            <span>Retorno de inversión</span>
            <strong>{results.paybackYears.toFixed(1)} años</strong>
          </div>
        </div>

        <p className="disclaimer">
          Estimación referencial. No considera subsidios, orientación del
          techo, sombras ni variaciones estacionales.
        </p>
      </main>
    </div>
  )
}

export default App
