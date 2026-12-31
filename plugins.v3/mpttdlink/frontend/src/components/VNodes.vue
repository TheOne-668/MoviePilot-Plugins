<script>
import { defineComponent } from 'vue'
// 极小渲染组件：props.nodes → 返回该 VNode 数组。
// 模板语法无法插值 VNode 数组时用它承载（与 AppPage.vue / GapfillCard.vue 原先各自定义的版本相同）。
export default defineComponent({
  name: 'VNodes',
  props: { nodes: { type: Array, default: () => [] } },
  setup(props) {
    return () => props.nodes
  }
})
</script>
