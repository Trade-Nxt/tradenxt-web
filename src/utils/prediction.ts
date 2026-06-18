/**
 * Simple analytics prediction using weighted moving average + linear trend.
 * Uses the last N months of data to predict the next month.
 */

interface MonthlyData {
  Orders: number;
  Spent: number;
}

interface PredictionResult {
  Orders: number;
  Spent: number;
  confidence: number; // 0-100
}

/**
 * Predict next month's values using weighted moving average with trend adjustment.
 * Weights recent months more heavily.
 */
export function predictNextMonth(history: MonthlyData[]): PredictionResult {
  if (history.length === 0) return { Orders: 0, Spent: 0, confidence: 0 };
  if (history.length === 1) return { Orders: history[0].Orders, Spent: history[0].Spent, confidence: 20 };

  const n = Math.min(history.length, 6); // Use last 6 months max
  const recent = history.slice(-n);

  // Weighted moving average (more weight to recent months)
  const weights = recent.map((_, i) => i + 1);
  const totalWeight = weights.reduce((s, w) => s + w, 0);

  const wmaOrders = recent.reduce((s, d, i) => s + d.Orders * weights[i], 0) / totalWeight;
  const wmaSpent = recent.reduce((s, d, i) => s + d.Spent * weights[i], 0) / totalWeight;

  // Linear trend (slope of last N months)
  const trendOrders = n >= 3 ? calculateTrend(recent.map(d => d.Orders)) : 0;
  const trendSpent = n >= 3 ? calculateTrend(recent.map(d => d.Spent)) : 0;

  // Combine WMA + trend
  const predictedOrders = Math.max(0, Math.round(wmaOrders + trendOrders));
  const predictedSpent = Math.max(0, Math.round(wmaSpent + trendSpent));

  // Confidence based on data consistency (lower variance = higher confidence)
  const variance = calculateVariance(recent.map(d => d.Orders));
  const mean = recent.reduce((s, d) => s + d.Orders, 0) / n;
  const cv = mean > 0 ? Math.sqrt(variance) / mean : 1; // coefficient of variation
  const confidence = Math.min(85, Math.max(15, Math.round((1 - cv) * 80 + n * 3)));

  return { Orders: predictedOrders, Spent: predictedSpent, confidence };
}

function calculateTrend(values: number[]): number {
  const n = values.length;
  if (n < 3) return 0;
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((s, v) => s + v, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (values[i] - yMean);
    den += (i - xMean) ** 2;
  }
  return den !== 0 ? num / den : 0;
}

function calculateVariance(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / n;
  return values.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
}
