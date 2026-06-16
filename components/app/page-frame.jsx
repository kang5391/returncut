export default function PageFrame({ title, description, children, action }) {
  return (
    <div className="page">
      <div className="topbar">
        <div>
          <div className="title">{title}</div>
          <div className="sub">{description}</div>
        </div>
        {action || null}
      </div>
      {children}
    </div>
  );
}
