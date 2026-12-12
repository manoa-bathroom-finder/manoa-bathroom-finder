/** The Footer appears at the bottom of every page. Rendered by the App Layout component. */
const Footer = () => (
  <footer className="mt-auto py-3 bg-light border-top">
    <div className="container text-center">
      <p className="mb-1 fw-semibold">Mānoa Bathroom Finder</p>
      <p className="mb-2 text-body-secondary">Built by UH Mānoa students</p>
      <nav aria-label="Footer" className="d-flex flex-wrap justify-content-center gap-3">
        <a href = "https://manoa-bathroom-finder.github.io/" className="text-body-secondary">About the Project</a>
        <a href = "https://github.com/manoa-bathroom-finder/manoa-bathroom-finder/issues" className="text-body-secondary">Give Feedback</a>
      </nav>
    </div>
  </footer>
);

export default Footer;
