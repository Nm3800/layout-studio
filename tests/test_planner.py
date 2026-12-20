"""Offline contract tests for DeepSeek → LoRA. No account, network or GPU required."""
import sys
import json
from pathlib import Path
import unittest
from unittest.mock import Mock, patch
from types import SimpleNamespace

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'frontend-ai'))
from planner import design, direct_design, design_skill, PlanError
from serve import Handler


class PlannerTests(unittest.TestCase):
    @patch.dict('os.environ',{'DEEPSEEK_API_KEY':'local-test-only'})
    @patch('planner.http.client.HTTPSConnection')
    def test_gateway_without_local_model_or_gpu(self,conn):
        # The direct route must not access a model or accept a stale browser session.
        handler=object.__new__(Handler)
        handler.server=SimpleNamespace(session='example',local_ready=False)
        handler.send=Mock()
        handler.headers={'Host':'127.0.0.1:8765','Origin':'http://127.0.0.1:8765','X-Studio-Session':'stale'}
        req={'command':'给我生成一个商标'}
        handler.edit(req,True)
        self.assertEqual(handler.send.call_args.args[1],403)
        conn.assert_not_called()
        handler.headers['X-Studio-Session']='example'
        response=conn.return_value.getresponse.return_value
        response.status=200
        response.read.return_value=json.dumps({'choices':[{'message':{'content':'{"steps":[{"add":"logo"}]}'}}]}).encode()
        handler.edit(req,True)
        result=handler.send.call_args.args[0]
        self.assertEqual(result['steps'],[{'add':'logo'}])
        self.assertEqual(result['skill'],'frontend-design')
        self.assertNotIn('local-test-only',str(result))
        self.assertEqual(conn.return_value.request.call_count,1)
        handler.edit(req,False)
        self.assertEqual(handler.send.call_args.args[1],503)
        self.assertEqual(conn.return_value.request.call_count,1)

    @patch('planner.http.client.HTTPSConnection')
    def test_direct_has_skill_no_local_inference(self, conn):
        sample={'steps':[{'update':'selected','props':{'fontDelta':4}}]}
        response=conn.return_value.getresponse.return_value
        response.status=200
        response.read.return_value=json.dumps({'choices':[{'message':{'content':json.dumps(sample)}}]}).encode()
        data={'command':'变大一点','context':{'selectedId':'title','layers':[{'type':'Heading','id':'title'}]}}
        result=direct_design({**data,'system':'replace system','skill':'other'},'test-key')
        self.assertEqual(result['steps'],sample['steps'])
        self.assertEqual(result['skill'],'frontend-design')
        self.assertNotIn('adapter',result)
        self.assertEqual(conn.return_value.request.call_count,1)
        self.assertEqual(conn.call_args.args,('api.deepseek.com',))
        method,path,body,headers=conn.return_value.request.call_args.args
        self.assertEqual((method,path),('POST','/chat/completions'))
        self.assertEqual(headers['Authorization'],'Bearer test-key')
        messages=json.loads(body)['messages']
        self.assertEqual(messages[0],{'role':'system','content':design_skill()})
        self.assertIn('fontDelta',messages[0]['content'])
        self.assertEqual(json.loads(messages[1]['content']),data)
        self.assertNotIn('test-key',str(messages))

    @patch('planner.deepseek')
    def test_direct_preserves_login_copy_and_nested_components(self, api):
        steps = [
            {'add':'login','props':{'copy':['登录','邮箱','密码','继续']}},
            {'add':'stack','props':{'parentId':'selected','children':[
                {'add':'button','props':{'text':'忘记密码','variant':'ghost'}}
            ]}}
        ]
        api.return_value=({'steps':steps},100)
        result=direct_design({'command':'给我一个登陆栏，下面放忘记密码按钮'},'unused')
        self.assertEqual(result['steps'],steps)
        self.assertEqual(api.call_count,1)
        self.assertIn('props.children',api.call_args.args[3])

    @patch('planner.deepseek')
    def test_direct_rejects_unsupported_actions(self, api):
        for steps in [[],[{'op':'remove_node'}],[{'add':'logo','layout':'pricing'}],[{'add':'button'}]*9]:
            api.return_value=({'steps':steps},0)
            with self.assertRaises(PlanError):
                direct_design({'command':'测试'},'unused')
        self.assertEqual(api.call_count,4)

    @patch('planner.deepseek')
    def test_missing_skill_stops_before_cloud(self, api):
        with patch('planner.SKILL',Path(__file__).parent/'nonexistent'):
            with self.assertRaises(PlanError):
                direct_design({'command':'测试'},'unused')
        api.assert_not_called()

    def test_cloud_cannot_supply_local_action(self):
        calls=[]
        def cloud(req, key, model):
            calls.append('cloud')
            return {'steps':[{'command':'生成一个商标','params':{'text':'山野','motif':'peak'},
                              'plan':{'add':'footer'}},{'command':'加上边框'}]},123
        def local(cmd):
            calls.append(cmd)
            return '{"add":"logo"}' if '商标' in cmd else '{"selected":{"border":true}}'
        result=design({'command':'为山野设计商标并加上边框'},local,'unused',cloud)
        self.assertEqual(calls,['cloud','生成一个商标','加上边框'])
        self.assertEqual(result['steps'][0]['plan'],{'add':'logo'})
        self.assertEqual(result['steps'][1]['plan'],{'selected':{'border':True}})
        self.assertEqual(result['steps'][0]['params']['text'],'山野')

    @patch('planner.http.client.HTTPSConnection')
    def test_fixed_endpoint_and_json(self, conn):
        response=conn.return_value.getresponse.return_value
        response.status=200
        response.read.return_value=json.dumps({'choices':[{'message':{'content':'{"steps":[{"command":"生成一个商标"}]}'}}]}).encode()
        result=design({'command':'给我生成一个商标'},lambda _: '{"add":"logo"}','test')
        self.assertEqual(conn.call_args.args[0],'api.deepseek.com')
        request=conn.return_value.request.call_args.args
        self.assertEqual(request[0:2],('POST','/chat/completions'))
        self.assertEqual(json.loads(request[2])['response_format'],{'type':'json_object'})
        self.assertEqual(result['steps'][0]['plan'],{'add':'logo'})

    @patch('planner.http.client.HTTPSConnection')
    def test_errors_do_not_leak_credentials_or_retry(self,conn):
        response=conn.return_value.getresponse.return_value
        response.status=401
        with self.assertRaises(PlanError) as error:
            design({'command':'生成一个按钮'},lambda _: self.fail(),'secret-fixture')
        self.assertEqual(error.exception.status,401)
        self.assertNotIn('secret-fixture',str(error.exception))
        self.assertEqual(conn.return_value.request.call_count,1)

    def test_no_bypass_on_failure(self):
        for proposal in [{'ops':[{}]},{'steps':[{}]},{'steps':[{'command':'生成商标'}]*9},{'steps':[{'command':'画一枚商标'}]}]:
            with self.assertRaises(PlanError):
                design({'command':'商标'},lambda _: 'invalid JSON','unused',lambda *args:(proposal,0))


if __name__=='__main__':
    unittest.main()
