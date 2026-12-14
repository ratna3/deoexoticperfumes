'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { EASINGS, SPRINGS } from '@/lib/motion/tokens';
import { useDeviceProfile } from '@/components/providers/device-provider';
import { EditorialIcon } from '@/components/ui/editorial-icon';
import styles from './notes-accordion.module.css';

export function NotesAccordion({ notes = {} }) {
  const { reducedMotion } = useDeviceProfile();
  const [openSections, setOpenSections] = useState({
    top: true,
    heart: true,
    base: true,
  });

  const layers = [
    {
      id: 'top',
      title: 'Head Notes (Top)',
      timing: '0–30 minutes',
      aroma: notes.top,
      icon: 'sparkle',
      delay: 0.05,
      transition: { duration: 0.3, ease: EASINGS.diffuse },
    },
    {
      id: 'heart',
      title: 'Heart Notes (Core)',
      timing: '30 minutes–4 hours',
      aroma: notes.heart,
      icon: 'vessel',
      delay: 0.15,
      transition: SPRINGS.layout,
    },
    {
      id: 'base',
      title: 'Base Notes (Grounding)',
      timing: '4–24+ hours',
      aroma: notes.base,
      icon: 'leaf',
      delay: 0.28,
      transition: { duration: 0.8, ease: EASINGS.settle },
    },
  ].filter((layer) => typeof layer.aroma === 'string' && layer.aroma.trim());

  if (layers.length === 0) return null;

  const toggleSection = (section) => {
    setOpenSections((current) => ({ ...current, [section]: !current[section] }));
  };

  return (
    <section className={styles.notesAccordion} aria-labelledby="composition-pyramid-title">
      <header className={styles.header}>
        <h2 className={styles.title} id="composition-pyramid-title">
          Olfactory Composition Pyramid
        </h2>
        <p className={styles.subtitle}>
          Explore the fragrance from its opening notes to its lasting foundation.
        </p>
      </header>

      <div className={styles.layers}>
        {layers.map((layer) => {
          const isOpen = Boolean(openSections[layer.id]);
          const panelId = `notes-layer-${layer.id}`;

          return (
            <section className={styles.layer} key={layer.id}>
              <button
                type="button"
                className={styles.layerButton}
                onClick={() => toggleSection(layer.id)}
                aria-expanded={isOpen}
                aria-controls={panelId}
              >
                <EditorialIcon name={layer.icon} className={styles.marker} />
                <span className={styles.layerHeading}>
                  <span className={styles.layerTitle}>{layer.title}</span>
                  <span className={styles.timing}>{layer.timing}</span>
                </span>
                <motion.span
                  className={styles.disclosure}
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={SPRINGS.layout}
                >
                  <EditorialIcon name="chevronDown" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    className={styles.layerContent}
                    initial={reducedMotion ? {} : { height: 0, opacity: 0 }}
                    animate={
                      reducedMotion
                        ? {}
                        : {
                            height: 'auto',
                            opacity: 1,
                            transition: layer.transition,
                          }
                    }
                    exit={
                      reducedMotion
                        ? {}
                        : {
                            height: 0,
                            opacity: 0,
                            transition: { duration: 0.2, ease: EASINGS.exhale },
                          }
                    }
                  >
                    <p className={styles.aroma}>{layer.aroma}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>
    </section>
  );
}
