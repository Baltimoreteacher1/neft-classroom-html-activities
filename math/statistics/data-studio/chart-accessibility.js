/* Accessible data model for Chart.js canvases in Data Studio. */
(function attachChartAccessibility(root) {
  const isPoint = (value) =>
    value !== null &&
    typeof value === "object" &&
    Object.hasOwn(value, "x") &&
    Object.hasOwn(value, "y");

  function tableModel(config, language = "en") {
    const spanish = String(language).toLowerCase().startsWith("es");
    const labels = Array.isArray(config?.data?.labels) ? config.data.labels : [];
    const datasets = Array.isArray(config?.data?.datasets) ? config.data.datasets : [];
    const pointSeries = datasets.some((dataset) =>
      Array.isArray(dataset.data) && dataset.data.some(isPoint),
    );

    if (pointSeries) {
      const xLabel = config?.options?.scales?.x?.title?.text || (spanish ? "X" : "X value");
      const yLabel = config?.options?.scales?.y?.title?.text || (spanish ? "Y" : "Y value");
      const rows = datasets.flatMap((dataset, seriesIndex) =>
        (Array.isArray(dataset.data) ? dataset.data : [])
          .filter(isPoint)
          .map((point, index) => [
            labels[index] ?? `${spanish ? "Punto" : "Point"} ${index + 1}`,
            dataset.label || `${spanish ? "Serie" : "Series"} ${seriesIndex + 1}`,
            point.x,
            point.y,
          ]),
      );
      return {
        headers: [spanish ? "Punto" : "Point", spanish ? "Serie" : "Series", xLabel, yLabel],
        rows,
      };
    }

    const series = datasets.map((dataset, index) => ({
      label: dataset.label || `${spanish ? "Serie" : "Series"} ${index + 1}`,
      values: Array.isArray(dataset.data) ? dataset.data : [],
    }));
    const count = Math.max(labels.length, ...series.map((item) => item.values.length), 0);
    return {
      headers: [spanish ? "Categoría" : "Category", ...series.map((item) => item.label)],
      rows: Array.from({ length: count }, (_, index) => [
        labels[index] ?? `${spanish ? "Registro" : "Record"} ${index + 1}`,
        ...series.map((item) => item.values[index] ?? "—"),
      ]),
    };
  }

  Object.defineProperty(root, "DataStudioChartAccessibility", {
    configurable: false,
    enumerable: false,
    value: Object.freeze({ tableModel }),
  });
})(window);
