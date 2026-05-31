import { defineInterface } from '@directus/extensions-sdk';
import InterfaceComponent from './interface.vue';

export default defineInterface({
  id: 'point-picker',
  name: 'Point Picker',
  icon: 'ads_click',
  description:
    'Click an image to capture pixel coordinates ({ x, y }) into a JSON ' +
    'field. The image is loaded from a singleton collection (e.g. app_config) ' +
    'so all editors pin against the same plan; coordinates are stored in the ' +
    'image\'s natural pixel space so they stay valid across browser sizes.',
  component: InterfaceComponent,
  types: ['json'],
  group: 'selection',
  recommendedDisplays: ['raw'],
  options: [
    {
      field: 'sourceCollection',
      name: 'Source collection',
      type: 'string',
      meta: {
        interface: 'system-collection',
        options: {
          includeSystem: false,
          includeSingleton: true,
        },
        note:
          'Singleton collection that holds the plan image reference. ' +
          'Defaults to `app_config`.',
        width: 'half',
      },
      schema: {
        default_value: 'app_config',
      },
    },
    {
      field: 'sourceField',
      name: 'Source field',
      type: 'string',
      meta: {
        interface: 'system-field',
        options: {
          collectionField: 'sourceCollection',
          typeAllowList: ['uuid'],
        },
        note:
          'Field on the source collection holding the directus_files UUID. ' +
          'Defaults to `festival_plan`.',
        width: 'half',
      },
      schema: {
        default_value: 'festival_plan',
      },
    },
    {
      field: 'markerColor',
      name: 'Marker colour',
      type: 'string',
      meta: {
        interface: 'select-color',
        width: 'half',
      },
      schema: {
        default_value: '#FF3B30',
      },
    },
  ],
});
