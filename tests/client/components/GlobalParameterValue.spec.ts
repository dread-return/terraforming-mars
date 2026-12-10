import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import GlobalParameterValue from '@/client/components/GlobalParameterValue.vue';
import {GlobalParameter} from '@/common/GlobalParameter';
import {BoardName} from '@/common/boards/BoardName';

describe('GlobalParameterValue', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(GlobalParameterValue, {
      ...globalConfig,
      props: {
        param: GlobalParameter.TEMPERATURE,
        value: -30,
        boardName: BoardName.THARSIS,
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  for (const run of [
    {boardName: BoardName.THARSIS, value: 30, isMax: true},
    {boardName: BoardName.AMAZONIS_PLANITIA, value: 30, isMax: false},
    {boardName: BoardName.AMAZONIS_PLANITIA, value: 33, isMax: true},
    {boardName: BoardName.THARSIS, value: 30, isMax: false, venusPhase2Track: true},
    {boardName: BoardName.THARSIS, value: 48, isMax: true, venusPhase2Track: true},
    {boardName: BoardName.AMAZONIS_PLANITIA, value: 33, isMax: false, venusPhase2Track: true},
    {boardName: BoardName.AMAZONIS_PLANITIA, value: 48, isMax: true, venusPhase2Track: true},
  ]) {
    const vp2 = run.venusPhase2Track === true ? ' with Venus Phase 2' : '';
    it(`Venus at ${run.value} on ${run.boardName}${vp2} is ${run.isMax ? '' : 'not '}at its maximum`, () => {
      const wrapper = shallowMount(GlobalParameterValue, {
        ...globalConfig,
        props: {
          param: GlobalParameter.VENUS,
          value: run.value,
          boardName: run.boardName,
          venusPhase2Track: run.venusPhase2Track ?? false,
        },
      });
      expect(wrapper.vm.isMax).eq(run.isMax);
    });
  }

  it('shows extra oceans past the maximum next to the checkmark', () => {
    const wrapper = shallowMount(GlobalParameterValue, {
      ...globalConfig,
      props: {
        param: GlobalParameter.OCEANS,
        value: 11,
        boardName: BoardName.THARSIS,
      },
    });
    expect(wrapper.vm.isMax).is.true;
    expect(wrapper.find('.checkmark').exists()).is.true;
    expect(wrapper.find('.global_params_extra').text()).eq('+2');
  });

  it('shows no extra count at exactly the maximum', () => {
    const wrapper = shallowMount(GlobalParameterValue, {
      ...globalConfig,
      props: {
        param: GlobalParameter.OCEANS,
        value: 9,
        boardName: BoardName.THARSIS,
      },
    });
    expect(wrapper.find('.global_params_extra').exists()).is.false;
  });
});
