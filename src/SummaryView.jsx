import React from "react";

const SummaryView = ({ scannedItems }) => {
  // Aggregate data by meat type
  const aggregateData = () => {
    const aggregated = scannedItems.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] || 0) + item.weight;
      return acc;
    }, {});

    // Convert to array of objects for easier rendering and round to 2 decimal places
    return Object.entries(aggregated).map(([type, weight]) => ({
      type,
      weight: Math.round(weight * 100) / 100,
    }));
  };

  const aggregatedData = aggregateData();

  if (scannedItems.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Summary by Meat Type</h2>
      <div className="bg-gray-800 rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-700">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Meat Type</th>
              <th className="px-4 py-3 text-right font-semibold">
                Total Weight (lbs)
              </th>
            </tr>
          </thead>
          <tbody>
            {aggregatedData.map((item, index) => (
              <tr
                key={item.type}
                className={index % 2 === 0 ? "bg-gray-800" : "bg-gray-750"}
              >
                <td className="px-4 py-3 font-medium">{item.type}</td>
                <td className="px-4 py-3 text-right text-gray-300">
                  {item.weight}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-700 border-t border-gray-600">
            <tr>
              <td className="px-4 py-3 font-bold">Total</td>
              <td className="px-4 py-3 text-right font-bold">
                {Math.round(
                  aggregatedData.reduce((sum, item) => sum + item.weight, 0) *
                    100
                ) / 100}{" "}
                lbs
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default SummaryView;
