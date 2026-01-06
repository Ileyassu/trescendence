

export class Router {

  private routes: Map<string, () => HTMLElement> = new Map();


  private container: HTMLElement;


  private notFoundComponent: () => HTMLElement = () => {
    const el = document.createElement('div');
    el.innerHTML = '<h1 style="color:white; font-size:60px; padding:20%">404 - Page Not Found</h1>';
    return el;
  };


  constructor(containerId: string) {

    const el = document.getElementById(containerId);


    if (!el) {
      throw new Error(
        `Router Error: Could not find element with id="${containerId}". ` +
        `Make sure there's a <div id="${containerId}"></div> in your HTML.`
      );
    }

    this.container = el;



    window.addEventListener('popstate', () => {

      this.loadPage(window.location.pathname);
    });
  }


  addRoute(path: string, component: () => HTMLElement) {

    const normalizedPath = this.normalizePath(path);


    this.routes.set(normalizedPath, component);
  }


  setNotFound(component: () => HTMLElement) {
    this.notFoundComponent = component;
  }


  navigate(path: string) {

    const normalizedPath = this.normalizePath(path);



    window.history.pushState({}, '', normalizedPath);


    this.loadPage(normalizedPath);
  }


  private loadPage(path: string) {

    // Strip query parameters and hash for route matching
    const pathWithoutQuery = path.split('?')[0].split('#')[0];
    const normalizedPath = this.normalizePath(pathWithoutQuery);


    const component = this.routes.get(normalizedPath);

    // Call cleanup function on the current page before unmounting
    const currentChild = this.container.firstElementChild as any;
    if (currentChild && typeof currentChild.__cleanup === 'function') {
      currentChild.__cleanup();
    }

    this.container.innerHTML = '';


    if (component) {
      this.container.append(component());
    } else {

      this.container.append(this.notFoundComponent());
    }
  }


  start() {


    document.addEventListener('click', (e) => {

      const target = e.target as HTMLElement;
      const anchor = target.closest('a') as HTMLAnchorElement | null;


      if (!anchor) return;


      const href = anchor.getAttribute('href');









      if (
        !href ||
        anchor.target ||
        anchor.hasAttribute('download') ||
        anchor.getAttribute('rel') === 'external' ||
        href.startsWith('http') ||
        href.startsWith('https') ||
        href.startsWith('mailto:') ||
        href.startsWith('#')
      ) {
        return;
      }


      e.preventDefault();


      this.navigate(href);
    });


    this.loadPage(window.location.pathname);
  }


  private normalizePath(path: string): string {

    if (!path.startsWith('/')) {
      path = '/' + path;
    }


    if (path !== '/' && path.endsWith('/')) {
      path = path.slice(0, -1);
    }

    return path;
  }
}
