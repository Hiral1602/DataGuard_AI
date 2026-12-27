
interface PlaceholderPageProps {
  title: string;
  description: string;
}

function PlaceholderPage({
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <div>
      <h2 className="text-3xl font-bold text-slate-900">
        {title}
      </h2>

      <p className="mt-2 text-slate-600">
        {description}
      </p>

      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8">
        <p className="text-slate-500">
          This module is under development.
        </p>
      </div>
    </div>
  );
}

export default PlaceholderPage;
