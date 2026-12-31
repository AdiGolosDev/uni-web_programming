// Default look of every Highcharts chart, matching the dark Darkly theme.
(function (window) {
  if (!window.Highcharts) return;
  const text = { color: "#dee2e6" };
  const axis = { labels: { style: text }, title: { style: text }, lineColor: "#6c757d", gridLineColor: "#444" };

  window.Highcharts.setOptions({
    chart: { backgroundColor: "transparent", style: { fontFamily: "inherit" } },
    xAxis: axis,
    yAxis: axis,
    legend: { itemStyle: text, itemHoverStyle: { color: "#fff" } },
    tooltip: { backgroundColor: "#222", style: text },
    plotOptions: { series: { borderWidth: 0 } },
    credits: { enabled: false },
  });
})(window);
