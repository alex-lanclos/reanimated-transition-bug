import { useState } from 'react'
import { Button, StyleSheet, Text, View } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import Animated from 'react-native-reanimated'

const INITIAL_DATA = Array.from({ length: 20 }, (_, i) => ({
  id: String(i),
  label: `Item ${i}`,
}))

const EXTRA_ITEM = { id: 'inserted', label: 'INSERTED ITEM' }

/**
 * Reproduction for reanimated 4.3.0 regression:
 * Dynamically toggling CSS transition styles on Animated.View while simultaneously
 * inserting/removing items from the list causes cells to disappear permanently.
 *
 * Steps to reproduce:
 * 1. Run on Android with reanimated 4.3.0
 * 2. Tap "Enable transitions & insert item" — transitions turn on and an item is inserted
 * 3. Tap "Disable transitions & remove item" — transitions turn off and the item is removed
 * 4. List cells disappear and don't recover
 *
 * Works correctly on reanimated 4.2.1.
 */
export default function App() {
  const [transitionsActive, setTransitionsActive] = useState(false)
  const [data, setData] = useState(INITIAL_DATA)

  const enableAndInsert = () => {
    setTransitionsActive(true)
    setData((prev) => [prev[0], EXTRA_ITEM, ...prev.slice(1)])
  }

  const disableAndRemove = () => {
    setTransitionsActive(false)
    setData((prev) => prev.filter((item) => item.id !== 'inserted'))
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reanimated CSS Transition Bug</Text>
      <Text style={styles.subtitle}>
        Toggle transitions while inserting/removing a list item
      </Text>
      <View style={styles.buttons}>
        <Button
          title="Enable transitions & insert item"
          onPress={enableAndInsert}
          disabled={transitionsActive}
        />
        <Button
          title="Disable transitions & remove item"
          onPress={disableAndRemove}
          disabled={!transitionsActive}
        />
      </View>
      <FlashList
        data={data}
        keyExtractor={(item) => item.id}
        estimatedItemSize={57}
        CellRendererComponent={({ children, style, ...props }) => (
          <Animated.View
            {...props}
            style={[
              style,
              {
                transitionProperty: transitionsActive
                  ? ['top', 'opacity']
                  : undefined,
                transitionDuration: transitionsActive
                  ? ['500ms', '500ms']
                  : undefined,
              },
            ]}
          >
            {children}
          </Animated.View>
        )}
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
