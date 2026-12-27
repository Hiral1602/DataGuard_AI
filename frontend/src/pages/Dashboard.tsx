
import { Link } from "react-router-dom";

const summary = [
  { label: "Datasets", value: "24" },
  { label: "Processed", value: "125,000" },
  { label: "Quality", value: "94.2%" },
  { label: "Failed", value: "7,250" },
];

const recentRuns = [
  {
    dataset: "Employees.xlsx",
    quality: "94%",
    status: "Completed",
  },
  {
    dataset: "Customers.csv",
    quality: "89%",
    status: "Completed",
  },
  {
    dataset: "Sales.xlsx",
    quality: "98%",
    status: "Completed",
  },
];

function Dashboard() {
  return (
    <div className="space-y-4">

      {/* Page heading */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <h2 className="text-xl font-bold">
          Main dashboard
        </h2>

        <Link
          to="/upload"
          className="rounded-sm bg-[#2d4d63] px-4 py-2 text-sm font-semibold text-white"
        >
          + New validation
        </Link>

      </div>

      {/* Summary cards */}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

        {summary.map((item) => (

          <div
            key={item.label}
            className="rounded-sm border border-[#cbd5e1] bg-white px-3 py-2"
          >
            <p className="text-xs text-slate-600">
              {item.label}
            </p>

            <p className="text-xl font-bold">
              {item.value}
            </p>

          </div>

        ))}

      </div>

      {/* Quality trend and recent runs */}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">

        <section className="rounded-sm border border-[#cbd5e1] p-3">

          <h3 className="text-sm font-bold">
            Quality trend
          </h3>

          <svg
            viewBox="0 0 400 140"
            className="mt-3 w-full"
            role="img"
            aria-label="Illustrative quality trend"
          >

            <polyline
              points="10,125 90,95 170,105 250,55 390,15"
              fill="none"
              stroke="#557f92"
              strokeWidth="2.5"
            />

          </svg>

        </section>

        <section className="overflow-hidden rounded-sm border border-[#cbd5e1]">

          <table className="w-full text-left text-xs">

            <thead className="bg-[#e8eff5]">

              <tr>
                <th className="px-3 py-2">
                  Recent runs
                </th>

                <th className="px-3 py-2">
                  Quality / status
                </th>
              </tr>

            </thead>

            <tbody>

              {recentRuns.map((run) => (

                <tr
                  key={run.dataset}
                  className="border-t border-[#cbd5e1]"
                >

                  <td className="px-3 py-3">
                    {run.dataset}
                  </td>

                  <td className="px-3 py-3">
                    {run.quality} {run.status}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </section>

      </div>

    </div>
  );
}

export default Dashboard;
