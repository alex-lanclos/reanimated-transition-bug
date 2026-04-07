import {
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react'
import { Button, StyleSheet, Text, View, type ViewProps } from 'react-native'
import { FlashList, type FlashListRef } from '@shopify/flash-list'
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated'

// ─── Data ────────────────────────────────────────────────────────────────────

const INITIAL_DATA = Array.from({ length: 20 }, (_, i) => ({
  id: String(i),
  label: `Item ${i}`,
}))

const EXTRA_ITEM = { id: 'inserted', label: 'INSERTED ITEM' }

// ─── CellRendererComponent (mirrors ListCellRendererComponent) ───────────────

type AnimationMode = 'layout' | 'presence' | 'none'

type CellAnimatorMethods = {
  startAnimating: (mode: Exclude<AnimationMode, 'none'>) => void
  stopAnimating: () => void
}

function CellRendererComponent({
  style,
  animator,
  children,
  ...props
}: ViewProps & { index: number; animator?: Ref<CellAnimatorMethods> }) {
  const [animationMode, setAnimationMode] = useState<AnimationMode>(
    animator ? 'presence' : 'none'
  )
  const previousAnimationMode = useRef(animationMode)

  useImperativeHandle(animator, () => ({
    startAnimating: (mode: AnimationMode) => {
      setAnimationMode((previous) => {
        if (previous === mode) return previous
        previousAnimationMode.current = previous
        return mode
      })
    },
    stopAnimating: () => {
      requestAnimationFrame(() => {
        setAnimationMode(previousAnimationMode.current ?? 'none')
      })
    },
  }))

  const hasLayoutAnimations = animationMode === 'layout' || animationMode === 'all'
  const hasPresenceAnimations = animationMode === 'presence' || animationMode === 'all'

  return (
    <Animated.View
      {...props}
      style={[
        style,
        {
          transitionProperty: hasLayoutAnimations
            ? ['top', 'opacity']
            : undefined,
          transitionDuration: hasLayoutAnimations
            ? ['500ms', '500ms']
            : undefined,
        },
      ]}
    >
      <Animated.View
        style={{ flex: 1 }}
        entering={
          hasPresenceAnimations
            ? FadeInDown.springify(600).dampingRatio(0.7)
            : undefined
        }
        exiting={hasPresenceAnimations ? FadeOut.duration(200) : undefined}
      >
        {children}
      </Animated.View>
    </Animated.View>
  )
}

// ─── App ─────────────────────────────────────────────────────────────────────

/**
 * Reproduction for reanimated 4.3.0 regression:
 *
 * Uses the same pattern as our production app:
 * - FlashList with a custom CellRendererComponent using Animated.View
 * - Cells have two animation modes: 'presence' (entering/exiting) and 'layout' (CSS transitions)
 * - prepareForLayoutAnimationRender() switches visible cells to 'layout' mode via imperative refs
 * - After a timeout, cells switch back to 'presence' mode
 *
 * Steps to reproduce:
 * 1. Run on Android with reanimated 4.3.0
 * 2. Tap "Insert item" — switches cells to layout mode, inserts an item, then reverts after 700ms
 * 3. Tap "Remove item" — same toggle, removes the item
 * 4. List cells disappear and don't recover
 *
 * Works correctly on reanimated 4.2.1.
 */
export default function App() {
  const [data, setData] = useState(INITIAL_DATA)
  const [hasExtra, setHasExtra] = useState(false)

  const listRef = useRef<FlashListRef<(typeof INITIAL_DATA)[0]>>(null)
  const cellAnimatorRefs = useRef<Record<number, CellAnimatorMethods | null>>(
    {}
  )
  const viewableIndices = useRef<Set<number>>(new Set())

  const prepareForLayoutAnimationRender = () => {
    viewableIndices.current.forEach((index) => {
      cellAnimatorRefs.current[index]?.startAnimating('layout')
    })

    // Revert to presence mode after animation completes
    setTimeout(() => {
      viewableIndices.current.forEach((index) => {
        cellAnimatorRefs.current[index]?.stopAnimating()
      })
    }, 700)
  }

  const insertItem = () => {
    prepareForLayoutAnimationRender()
    setData((prev) => [prev[0], EXTRA_ITEM, ...prev.slice(1)])
    setHasExtra(true)
  }

  const removeItem = () => {
    prepareForLayoutAnimationRender()
    setData((prev) => prev.filter((item) => item.id !== 'inserted'))
    setHasExtra(false)
  }

  const WrappedCellRenderer = useCallback(
    ({ style, ...cellProps }: ViewProps & { index: number }) => {
      const storeAnimator: Ref<CellAnimatorMethods> = (el) => {
        cellAnimatorRefs.current[cellProps.index] = el
      }

      return (
        <CellRendererComponent
          {...cellProps}
          animator={storeAnimator}
          style={style}
        />
      )
    },
    []
  )

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reanimated CSS Transition Bug</Text>
      <Text style={styles.subtitle}>
        Insert then remove an item — cells disappear on 4.3.0
      </Text>
      <View style={styles.buttons}>
        <Button
          title="Insert item"
          onPress={insertItem}
          disabled={hasExtra}
        />
        <Button
          title="Remove item"
          onPress={removeItem}
          disabled={!hasExtra}
        />
      </View>
      <FlashList
        ref={listRef}
        data={data}
        keyExtractor={(item) => item.id}
        estimatedItemSize={57}
        CellRendererComponent={WrappedCellRenderer}
        onViewableItemsChanged={({ viewableItems }) => {
          viewableIndices.current = new Set(
            viewableItems?.flatMap(({ index }) => index ?? []) ?? []
          )
        }}
        renderItem={({ item }) => (
          <View
            style={[
              styles.item,
              item.id === 'inserted' && styles.insertedItem,
            ]}
          >
            <Text>{item.label}</Text>
          </View>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  buttons: {
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  item: {
    padding: 16,
    borderBottomWidth: 1,
    borderColor: '#eee',
  },
  insertedItem: {
    backgroundColor: '#e0f7fa',
  },
})
