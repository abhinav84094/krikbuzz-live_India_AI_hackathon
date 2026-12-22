
import { Prediction } from "../models/prediction.model.js";

export async function getMatchLeaderboard(matchId: string) {
  const leaderboard = await Prediction.aggregate([
    {
      $match: {
        matchId,
        isEvaluated: true,
      },
    },
    {
      $group: {
        _id: "$userId",
        totalPoints: { $sum: "$points" },
        predictionsCount: { $sum: 1 },
        correctPredictions: {
          $sum: {
            $cond: [{ $eq: ["$points", 10] }, 1, 0],
          },
        },
      },
    },
    {
      $sort: {
        totalPoints: -1,
        correctPredictions: -1,
      },
    },
    {
      $limit: 100,
    },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },
    {
      $unwind: {
        path: "$user",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 0,
        userId: "$_id",
        name: {
          $ifNull: ["$user.name", "Fan"],
        },
        totalPoints: 1,
        predictionsCount: 1,
        correctPredictions: 1,
      },
    },
  ]);

  return leaderboard.map((entry, index) => ({
    rank: index + 1,
    ...entry,
  }));
}
