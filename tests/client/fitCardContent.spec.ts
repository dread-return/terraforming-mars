import {expect} from 'chai';
import {cardContentFits, fitCardContent, fitCardContentWhenVisible, MIN_ZOOM} from '@/client/utils/fitCardContent';

type Box = {left: number, top: number, width: number, height: number};

function rect(b: Box): DOMRect {
  return {...b, x: b.left, y: b.top, right: b.left + b.width, bottom: b.top + b.height, toJSON: () => b} as DOMRect;
}

function setRect(el: Element, b: Box) {
  el.getBoundingClientRect = () => rect(b);
}

const CARD: Box = {left: 0, top: 0, width: 200, height: 300};

/*
 * A card whose content needs `needed` px of height at zoom 1 in a 260 px box. jsdom does no layout, so the
 * content's scroll height follows the zoom the fitting code sets.
 */
function makeCard(needed: number | (() => number)): {card: HTMLElement, content: HTMLElement} {
  const card = document.createElement('div');
  card.className = 'card-container';
  card.innerHTML = '<div class="card-content-wrapper"><div class="card-content"></div></div><div class="card-points"></div>';
  document.body.appendChild(card);
  const content = card.querySelector<HTMLElement>('.card-content')!;
  setRect(card, CARD);
  setRect(card.querySelector('.card-points')!, {left: 150, top: 250, width: 40, height: 40});
  Object.defineProperty(content, 'clientHeight', {get: () => 260});
  Object.defineProperty(content, 'scrollHeight', {get: () => {
    const zoom = Number(content.style.getPropertyValue('--card-fit') || '1');
    return (typeof needed === 'number' ? needed : needed()) * zoom;
  }});
  return {card, content};
}

describe('fitCardContent', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('leaves a card without laid-out content alone', () => {
    const card = document.createElement('div');
    card.className = 'card-container';
    card.innerHTML = '<div class="card-content-wrapper"><div class="card-content">text</div></div>';
    document.body.appendChild(card);
    // jsdom does no layout: the card has no size, so nothing is measured or zoomed.
    expect(fitCardContent(card)).eq(1);
    expect(card.querySelector('.card-content')?.classList.contains('card-content--fit')).is.false;
  });

  it('leaves a card with no content box alone', () => {
    const card = document.createElement('div');
    setRect(card, CARD);
    expect(fitCardContent(card)).eq(1);
  });

  it('never zooms below the minimum', () => {
    expect(MIN_ZOOM).to.be.greaterThan(0.6);
  });

  it('content that fits is not zoomed', () => {
    const {card, content} = makeCard(200);
    expect(fitCardContent(card)).eq(1);
    expect(content.classList.contains('card-content--fit')).is.false;
    expect(content.style.getPropertyValue('--card-fit')).eq('');
  });

  it('content that is too tall is zoomed out just enough to fit', () => {
    // Fits at about 0.77 (fitting allows 1 px of overflow).
    const {card, content} = makeCard(340);
    const zoom = fitCardContent(card);
    expect(zoom).to.be.within(0.72, 261 / 340);
    expect(content.classList.contains('card-content--fit')).is.true;
    expect(Number(content.style.getPropertyValue('--card-fit'))).eq(zoom);
  });

  it('content that doesn\'t fit even at the minimum stays at the minimum', () => {
    const {card, content} = makeCard(1000);
    expect(fitCardContent(card)).eq(MIN_ZOOM);
    expect(Number(content.style.getPropertyValue('--card-fit'))).eq(MIN_ZOOM);
  });

  it('fitting again after the content shrank removes the zoom', () => {
    let needed = 340;
    const {card, content} = makeCard(() => needed);
    fitCardContent(card);
    expect(content.classList.contains('card-content--fit')).is.true;
    needed = 100;
    expect(fitCardContent(card)).eq(1);
    expect(content.classList.contains('card-content--fit')).is.false;
  });

  describe('cardContentFits', () => {
    function withIcon(icon: Box) {
      const {card, content} = makeCard(100);
      const el = document.createElement('div');
      el.className = 'card-item-container';
      content.appendChild(el);
      setRect(el, icon);
      return {card, content};
    }

    it('an icon inside the card, clear of the badges, fits', () => {
      const {card, content} = withIcon({left: 20, top: 20, width: 40, height: 40});
      expect(cardContentFits(card, content)).is.true;
    });

    it('an icon under the victory point badge doesn\'t fit', () => {
      const {card, content} = withIcon({left: 140, top: 240, width: 40, height: 40});
      expect(cardContentFits(card, content)).is.false;
    });

    it('an icon sticking out of the card doesn\'t fit', () => {
      const {card, content} = withIcon({left: 180, top: 20, width: 40, height: 40});
      expect(cardContentFits(card, content)).is.false;
    });

    it('an icon with no size is ignored', () => {
      const {card, content} = withIcon({left: 500, top: 500, width: 0, height: 0});
      expect(cardContentFits(card, content)).is.true;
    });

    describe('text', () => {
      let original: typeof document.createRange;
      let lines: Array<Box>;

      beforeEach(() => {
        original = document.createRange;
        lines = [];
        document.createRange = () => ({
          selectNodeContents: () => {},
          getClientRects: () => lines.map(rect),
        }) as unknown as Range;
      });

      afterEach(() => {
        document.createRange = original;
      });

      function withText(line: Box) {
        const {card, content} = makeCard(100);
        content.textContent = 'Increase your plant production 1 step.';
        lines = [line];
        return {card, content};
      }

      it('a line clear of the edges and badges fits', () => {
        const {card, content} = withText({left: 10, top: 100, width: 150, height: 12});
        expect(cardContentFits(card, content)).is.true;
      });

      it('a line running under the victory point badge doesn\'t fit', () => {
        const {card, content} = withText({left: 10, top: 260, width: 180, height: 12});
        expect(cardContentFits(card, content)).is.false;
      });

      it('a line past the card\'s edge doesn\'t fit', () => {
        const {card, content} = withText({left: 10, top: 100, width: 195, height: 12});
        expect(cardContentFits(card, content)).is.false;
      });

      it('blank text and empty lines are ignored', () => {
        const {card, content} = makeCard(100);
        content.textContent = '   ';
        lines = [{left: 500, top: 500, width: 10, height: 10}];
        expect(cardContentFits(card, content)).is.true;
        content.textContent = 'text';
        lines = [{left: 500, top: 500, width: 0, height: 10}];
        expect(cardContentFits(card, content)).is.true;
      });
    });
  });

  describe('fitCardContentWhenVisible', () => {
    it('does nothing where the browser has no IntersectionObserver', () => {
      const {card} = makeCard(100);
      const saved = (window as unknown as {IntersectionObserver?: unknown}).IntersectionObserver;
      delete (window as unknown as {IntersectionObserver?: unknown}).IntersectionObserver;
      expect(() => fitCardContentWhenVisible(card)).not.to.throw();
      (window as unknown as {IntersectionObserver?: unknown}).IntersectionObserver = saved;
    });

    it('fits a card once it comes into view', () => {
      let callback: ((entries: Array<{isIntersecting: boolean, target: Element}>) => void) | undefined;
      const observed: Array<Element> = [];
      const saved = (window as unknown as {IntersectionObserver?: unknown}).IntersectionObserver;
      (window as unknown as {IntersectionObserver?: unknown}).IntersectionObserver = class {
        constructor(cb: (entries: Array<{isIntersecting: boolean, target: Element}>) => void) {
          callback = cb;
        }
        observe(el: Element) {
          observed.push(el);
        }
        unobserve(el: Element) {
          const i = observed.indexOf(el);
          if (i >= 0) {
            observed.splice(i, 1);
          }
        }
      };
      try {
        const {card, content} = makeCard(340);
        fitCardContentWhenVisible(card);
        expect(observed).deep.eq([card]);
        callback!([{isIntersecting: true, target: card}]);
        expect(observed).is.empty;
        expect(content.classList.contains('card-content--fit')).is.true;
      } finally {
        (window as unknown as {IntersectionObserver?: unknown}).IntersectionObserver = saved;
      }
    });
  });
});
