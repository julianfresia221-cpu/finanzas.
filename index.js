import { Transaccion } from "./classes/Transaccion.js";

const formulario = document.getElementById("formulario");
const inputDescripcion = document.getElementById("descripcion");
const inputMonto = document.getElementById("monto");
const inputFecha = document.getElementById("fecha");
const selectTipo = document.getElementById("tipo");
const selectCategoria = document.getElementById("categoria");
const historial = document.getElementById("historial");

const ingresosTotal = document.getElementById("ingresos-totales");
const gastosTotal = document.getElementById("gastos-totales");
const balanceNeto = document.getElementById("balance-neto");

// Instancias de Chart.js
let chartCategorias = null;
let chartTemporal = null;

// Inicializar fecha actual por defecto en el input
inputFecha.valueAsDate = new Date();

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const descripcion = inputDescripcion.value;
  const monto = parseFloat(inputMonto.value);
  const tipo = selectTipo.value;
  const categoria = selectCategoria.value;
  const fecha = inputFecha.value;

  const nueva = new Transaccion(descripcion, monto, tipo, categoria, fecha);
  Transaccion.agregar(nueva);

  actualizarApp();
  formulario.reset();
  inputFecha.valueAsDate = new Date(); // Resetear fecha a hoy
});

historial.addEventListener("click", (e) => {
  const id = Number(e.target.dataset.id);
  if (!id) return;

  Transaccion.eliminar(id);
  actualizarApp();
});

function actualizarApp() {
  mostrarHistorial();
  calcularBalance();
  actualizarGraficos();
}

function mostrarHistorial() {
  historial.innerHTML = "";

  for (const transaccion of Transaccion.historial) {
    let color = transaccion.tipo === "ingreso" ? "text-emerald-600 font-semibold" : "text-rose-600 font-semibold";
    const signo = transaccion.tipo === "ingreso" ? "+" : "-";

    historial.innerHTML += `
        <tr class="border-b border-gray-100">
            <td class="py-2.5 text-gray-500">${transaccion.fecha || '-'}</td>
            <td class="py-2.5">${transaccion.descripcion}</td>
            <td class="py-2.5 text-gray-500 capitalize">${transaccion.categoria}</td>
            <td class="py-2.5 ${color}">${signo}$${transaccion.monto.toFixed(2)}</td>
            <td class="py-2.5 text-right"><button data-id="${transaccion.id}" class="text-xs text-red-500 hover:underline">Eliminar</button></td>
        </tr>
        `;
  }
}

function calcularBalance() {
  let ingreso = 0;
  let gasto = 0;

  for (const transaccion of Transaccion.historial) {
    if (transaccion.tipo === "ingreso") {
      ingreso += transaccion.monto;
    } else {
      gasto += transaccion.monto;
    }
  }
  let balance = ingreso - gasto;

  ingresosTotal.innerText = "$" + ingreso.toFixed(2);
  gastosTotal.innerText = "$" + gasto.toFixed(2);
  balanceNeto.innerText = "$" + balance.toFixed(2);
}

function actualizarGraficos() {
  // 1. Gráfico de Barras por Categoría
  const categoriasTotales = { sueldo: 0, comida: 0, transporte: 0, otros: 0 };
  
  for (const t of Transaccion.historial) {
    if (categoriasTotales.hasOwnProperty(t.categoria)) {
      categoriasTotales[t.categoria] += t.monto;
    }
  }

  const ctxCat = document.getElementById("graficoCategorias").getContext("2d");
  if (chartCategorias) chartCategorias.destroy();

  chartCategorias = new Chart(ctxCat, {
    type: "bar",
    data: {
      labels: ["Sueldo", "Comida", "Transporte", "Otros"],
      datasets: [{
        label: "Monto por Categoría",
        data: [categoriasTotales.sueldo, categoriasTotales.comida, categoriasTotales.transporte, categoriasTotales.otros],
        backgroundColor: ["#10b981", "#f59e0b", "#3b82f6", "#6b7280"],
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } }
    }
  });

  // 2. Gráfico de Líneas (Evolución Temporal)
  // Ordenar transacciones por fecha cronológicamente
  const transaccionesOrdenadas = [...Transaccion.historial].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
  
  const fechasUnicas = [...new Set(transaccionesOrdenadas.map(t => t.fecha))];
  
  let ingresoAcumulado = 0;
  let gastoAcumulado = 0;
  const datosIngresos = [];
  const datosEgresos = [];
  const datosBalance = [];

  fechasUnicas.forEach(fecha => {
    const transaccionesFecha = transaccionesOrdenadas.filter(t => t.fecha === fecha);
    transaccionesFecha.forEach(t => {
      if (t.tipo === "ingreso") ingresoAcumulado += t.monto;
      else gastoAcumulado += t.monto;
    });
    datosIngresos.push(ingresoAcumulado);
    datosEgresos.push(gastoAcumulado);
    datosBalance.push(ingresoAcumulado - gastoAcumulado);
  });

  const ctxTemp = document.getElementById("graficoTemporal").getContext("2d");
  if (chartTemporal) chartTemporal.destroy();

  chartTemporal = new Chart(ctxTemp, {
    type: "line",
    data: {
      labels: fechasUnicas,
      datasets: [
        { label: "Ingresos", data: datosIngresos, borderColor: "#10b981", backgroundColor: "#10b981", tension: 0.1 },
        { label: "Egresos", data: datosEgresos, borderColor: "#f43f5e", backgroundColor: "#f43f5e", tension: 0.1 },
        { label: "Balance", data: datosBalance, borderColor: "#3b82f6", backgroundColor: "#3b82f6", tension: 0.1 }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom' } }
    }
  });
}