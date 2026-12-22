
import { Prediction } from "../models/prediction.model.js";
import { PredictionBucket } from "../types/prediction.types.js";

function getBucket(totalRuns: number): PredictionBucket {
  if (totalRuns <= 5) {
    return "0-5";
  }

  if (totalRuns <= 10) {
    return "6-10";
  }

  return "11+";
}

function calculatePoints(
  predicted: PredictionBucket,
  actual: PredictionBucket
): number {
  if (predicted === actual) {
    return 10;
  }

  const buckets: PredictionBucket[] = [
    "0-5",
    "6-10",
    "11+",
  ];

  const predictedIndex = buckets.indexOf(predicted);
  const actualIndex = buckets.indexOf(actual);

  if (Math.abs(predictedIndex - actualIndex) === 1) {
    return 3;
  }

  return 0;
}

export async function evaluateOverPredictions(
  matchId: string,
  innings: number,
  overNumber: number,
  actualRuns: number
) {
  const actualBucket = getBucket(actualRuns);

  const predictions = await Prediction.find({
    matchId,
    innings,
    overNumber,
    isEvaluated: false,
  });

  const results = [];

  for (const prediction of predictions) {
    const points = calculatePoints(
      prediction.predictedBucket,
      actualBucket
    );

    prediction.actualBucket = actualBucket;
    prediction.points = points;
    prediction.isEvaluated = true;

    await prediction.save();

    results.push({
      userId: prediction.userId,
      predictedBucket: prediction.predictedBucket,
      actualBucket,
      points,
    });
  }

  return results;
}
